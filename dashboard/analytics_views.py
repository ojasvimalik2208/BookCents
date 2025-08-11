from django.shortcuts import render, get_object_or_404
from django.contrib.auth.decorators import login_required
from django.http import JsonResponse
from django.db.models import Count, Avg, Q, F
from django.utils import timezone
from datetime import datetime, timedelta
from django.core.paginator import Paginator
from django.views.decorators.http import require_http_methods
from django.template.loader import render_to_string

from users.models import User
from tasks.models import Task, Comment, Document
from .models import UserActivity, SystemMetrics, TaskPerformance
import json

def get_client_ip(request):
    """Get client IP address from request"""
    x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
    if x_forwarded_for:
        ip = x_forwarded_for.split(',')[0]
    else:
        ip = request.META.get('REMOTE_ADDR')
    return ip

def log_user_activity(user, activity_type, description="", task_id=None, request=None, additional_data=None):
    """Log user activity for analytics"""
    activity_data = {
        'user': user,
        'activity_type': activity_type,
        'description': description,
        'task_id': task_id,
        'additional_data': additional_data or {}
    }
    
    if request:
        activity_data.update({
            'ip_address': get_client_ip(request),
            'user_agent': request.META.get('HTTP_USER_AGENT', '')
        })
    
    return UserActivity.objects.create(**activity_data)

@login_required
def analytics_dashboard(request):
    """Main analytics dashboard for admins"""
    if request.user.role != 'admin':
        return render(request, 'dashboard/access_denied.html')
    
    # Generate today's metrics if not exists
    today_metrics = SystemMetrics.generate_daily_metrics()
    
    # Get recent metrics for charts
    last_30_days = timezone.now().date() - timedelta(days=30)
    recent_metrics = SystemMetrics.objects.filter(date__gte=last_30_days).order_by('date')
    
    # Calculate growth rates
    yesterday = timezone.now().date() - timedelta(days=1)
    yesterday_metrics = SystemMetrics.objects.filter(date=yesterday).first()
    
    user_growth = 0
    task_growth = 0
    if yesterday_metrics:
        user_growth = ((today_metrics.total_users - yesterday_metrics.total_users) / 
                      max(yesterday_metrics.total_users, 1)) * 100
        task_growth = ((today_metrics.total_tasks - yesterday_metrics.total_tasks) / 
                      max(yesterday_metrics.total_tasks, 1)) * 100
    
    # Top performing professionals
    top_professionals = User.objects.filter(
        role='professional',
        assigned_tasks__status='completed'
    ).annotate(
        completed_count=Count('assigned_tasks', filter=Q(assigned_tasks__status='completed')),
        avg_completion_time=Avg('assigned_tasks__performance__completion_time_hours')
    ).order_by('-completed_count')[:5]
    
    # Recent activities
    recent_activities = UserActivity.objects.select_related('user')[:20]
    
    context = {
        'today_metrics': today_metrics,
        'recent_metrics': recent_metrics,
        'user_growth': round(user_growth, 2),
        'task_growth': round(task_growth, 2),
        'top_professionals': top_professionals,
        'recent_activities': recent_activities,
        'chart_data': prepare_chart_data(recent_metrics),
    }
    
    return render(request, 'dashboard/analytics_dashboard.html', context)

@login_required
def live_metrics(request):
    """HTMX endpoint for live metrics updates"""
    if request.user.role != 'admin':
        return JsonResponse({'error': 'Access denied'}, status=403)
    
    # Get current metrics
    today_metrics = SystemMetrics.generate_daily_metrics()
    
    # Get real-time counts
    pending_tasks = Task.objects.filter(status='initiated').count()
    active_users_today = UserActivity.objects.filter(
        timestamp__date=timezone.now().date()
    ).values('user').distinct().count()
    
    context = {
        'today_metrics': today_metrics,
        'pending_tasks': pending_tasks,
        'active_users_today': active_users_today,
    }
    
    if request.htmx:
        return render(request, 'dashboard/partials/live_metrics.html', context)
    return JsonResponse(context)

@login_required
def task_analytics(request):
    """Task-specific analytics"""
    if request.user.role not in ['admin', 'professional']:
        return render(request, 'dashboard/access_denied.html')
    
    # Filter tasks based on user role
    if request.user.role == 'professional':
        tasks = Task.objects.filter(professional=request.user)
    else:
        tasks = Task.objects.all()
    
    # Task status distribution
    status_distribution = tasks.values('status').annotate(count=Count('id'))
    
    # Task type distribution
    type_distribution = tasks.values('task_type').annotate(count=Count('id'))
    
    # Performance metrics
    avg_completion_time = TaskPerformance.objects.filter(
        task__in=tasks,
        completion_time_hours__isnull=False
    ).aggregate(avg_time=Avg('completion_time_hours'))['avg_time']
    
    avg_response_time = TaskPerformance.objects.filter(
        task__in=tasks,
        response_time_hours__isnull=False
    ).aggregate(avg_time=Avg('response_time_hours'))['avg_time']
    
    # Recent task performance
    recent_tasks = tasks.select_related('performance', 'client', 'professional').order_by('-created_at')[:10]
    
    context = {
        'status_distribution': list(status_distribution),
        'type_distribution': list(type_distribution),
        'avg_completion_time': round(avg_completion_time or 0, 2),
        'avg_response_time': round(avg_response_time or 0, 2),
        'recent_tasks': recent_tasks,
        'total_tasks': tasks.count(),
    }
    
    return render(request, 'dashboard/task_analytics.html', context)

@login_required
@require_http_methods(["GET"])
def user_activity_feed(request):
    """HTMX endpoint for real-time activity feed"""
    if request.user.role != 'admin':
        return JsonResponse({'error': 'Access denied'}, status=403)
    
    # Get recent activities
    activities = UserActivity.objects.select_related('user').order_by('-timestamp')[:10]
    
    context = {'activities': activities}
    
    if request.htmx:
        return render(request, 'dashboard/partials/activity_feed.html', context)
    return JsonResponse({'activities': [str(a) for a in activities]})

@login_required
def performance_report(request):
    """Generate performance reports"""
    if request.user.role not in ['admin', 'professional']:
        return render(request, 'dashboard/access_denied.html')
    
    # Date range filtering
    start_date = request.GET.get('start_date')
    end_date = request.GET.get('end_date')
    
    if not start_date:
        start_date = (timezone.now() - timedelta(days=30)).date()
    else:
        start_date = datetime.strptime(start_date, '%Y-%m-%d').date()
    
    if not end_date:
        end_date = timezone.now().date()
    else:
        end_date = datetime.strptime(end_date, '%Y-%m-%d').date()
    
    # Filter tasks based on user role and date range
    if request.user.role == 'professional':
        tasks = Task.objects.filter(
            professional=request.user,
            created_at__date__range=[start_date, end_date]
        )
    else:
        tasks = Task.objects.filter(created_at__date__range=[start_date, end_date])
    
    # Calculate performance metrics
    performance_data = {
        'total_tasks': tasks.count(),
        'completed_tasks': tasks.filter(status='completed').count(),
        'in_progress_tasks': tasks.filter(status='in_progress').count(),
        'pending_tasks': tasks.filter(status='initiated').count(),
    }
    
    # Calculate completion rate
    if performance_data['total_tasks'] > 0:
        performance_data['completion_rate'] = round(
            (performance_data['completed_tasks'] / performance_data['total_tasks']) * 100, 2
        )
    else:
        performance_data['completion_rate'] = 0
    
    # Professional performance (for admin view)
    professional_performance = []
    if request.user.role == 'admin':
        professionals = User.objects.filter(role='professional')
        for prof in professionals:
            prof_tasks = tasks.filter(professional=prof)
            prof_completed = prof_tasks.filter(status='completed').count()
            prof_total = prof_tasks.count()
            
            if prof_total > 0:
                professional_performance.append({
                    'professional': prof,
                    'total_tasks': prof_total,
                    'completed_tasks': prof_completed,
                    'completion_rate': round((prof_completed / prof_total) * 100, 2),
                    'avg_completion_time': TaskPerformance.objects.filter(
                        task__professional=prof,
                        completion_time_hours__isnull=False
                    ).aggregate(avg=Avg('completion_time_hours'))['avg'] or 0
                })
    
    context = {
        'performance_data': performance_data,
        'professional_performance': professional_performance,
        'start_date': start_date,
        'end_date': end_date,
        'date_range_days': (end_date - start_date).days,
    }
    
    return render(request, 'dashboard/performance_report.html', context)

@login_required
@require_http_methods(["POST"])
def quick_task_update(request, task_id):
    """HTMX endpoint for quick task status updates"""
    task = get_object_or_404(Task, task_id=task_id)
    
    # Check permissions
    if request.user.role == 'professional' and task.professional != request.user:
        return JsonResponse({'error': 'Permission denied'}, status=403)
    elif request.user.role == 'client' and task.client != request.user:
        return JsonResponse({'error': 'Permission denied'}, status=403)
    elif request.user.role not in ['admin', 'professional', 'client']:
        return JsonResponse({'error': 'Permission denied'}, status=403)
    
    new_status = request.POST.get('status')
    if new_status in dict(Task.STATUS_CHOICES):
        old_status = task.status
        task.status = new_status
        task.save()
        
        # Log activity
        log_user_activity(
            user=request.user,
            activity_type='status_changed',
            description=f"Status changed from {old_status} to {new_status}",
            task_id=task.task_id,
            request=request
        )
        
        # Update task performance metrics
        performance, created = TaskPerformance.objects.get_or_create(task=task)
        performance.calculate_metrics()
        
        context = {
            'task': task,
            'success': True,
            'message': f'Task status updated to {task.get_status_display()}'
        }
        
        if request.htmx:
            return render(request, 'dashboard/partials/task_status_update.html', context)
        return JsonResponse(context)
    
    return JsonResponse({'error': 'Invalid status'}, status=400)

def prepare_chart_data(metrics_queryset):
    """Prepare data for charts"""
    chart_data = {
        'dates': [],
        'users': [],
        'tasks': [],
        'completion_rates': []
    }
    
    for metric in metrics_queryset:
        chart_data['dates'].append(metric.date.strftime('%Y-%m-%d'))
        chart_data['users'].append(metric.total_users)
        chart_data['tasks'].append(metric.total_tasks)
        
        # Calculate completion rate
        if metric.total_tasks > 0:
            completion_rate = (metric.completed_tasks / metric.total_tasks) * 100
        else:
            completion_rate = 0
        chart_data['completion_rates'].append(round(completion_rate, 2))
    
    return chart_data

@login_required
def export_report(request):
    """Export analytics report as JSON"""
    if request.user.role != 'admin':
        return JsonResponse({'error': 'Access denied'}, status=403)
    
    # Get date range
    days = int(request.GET.get('days', 30))
    start_date = timezone.now().date() - timedelta(days=days)
    
    # Get metrics
    metrics = SystemMetrics.objects.filter(date__gte=start_date).order_by('date')
    
    # Prepare export data
    export_data = {
        'report_generated': timezone.now().isoformat(),
        'date_range': f"{start_date} to {timezone.now().date()}",
        'summary': {
            'total_users': User.objects.count(),
            'total_tasks': Task.objects.count(),
            'total_professionals': User.objects.filter(role='professional').count(),
            'completion_rate': Task.objects.filter(status='completed').count() / max(Task.objects.count(), 1) * 100
        },
        'daily_metrics': []
    }
    
    for metric in metrics:
        export_data['daily_metrics'].append({
            'date': metric.date.isoformat(),
            'total_users': metric.total_users,
            'new_users': metric.new_users,
            'active_users': metric.active_users,
            'total_tasks': metric.total_tasks,
            'new_tasks': metric.new_tasks,
            'completed_tasks': metric.completed_tasks,
            'avg_completion_time': metric.avg_task_completion_time
        })
    
    response = JsonResponse(export_data)
    response['Content-Disposition'] = f'attachment; filename="analytics_report_{timezone.now().date()}.json"'
    return response
