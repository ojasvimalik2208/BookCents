from django.shortcuts import render, redirect, get_object_or_404
from django.contrib.auth.decorators import login_required
from django.contrib.auth import authenticate, login, logout
from django.contrib import messages
from django.http import JsonResponse
from django.db import models
from django.views.decorators.http import require_http_methods
from django.core.paginator import Paginator
from users.models import User, BlacklistedPAN
from tasks.models import Task, Document, Comment, ProfessionalRating
from dashboard.models import UserActivity, SystemMetrics, TaskPerformance
from users.serializers import ClientRegistrationSerializer, ProfessionalRegistrationSerializer
from django.utils import timezone
from tasks.serializers import TaskCreationSerializer
import random
import json

def home(request):
    """Landing page"""
    if request.user.is_authenticated:
        return redirect('dashboard')
    return render(request, 'dashboard/home.html')

def validate_pan_for_registration(pan_number):
    """Validate PAN number for registration - check blacklist and existing users"""
    if not pan_number:
        return True, None  # PAN is optional for clients
    
    # Check if PAN is in blacklist
    if BlacklistedPAN.is_pan_blacklisted(pan_number):
        blacklisted_pan = BlacklistedPAN.objects.get(pan_number=pan_number)
        blacklisted_pan.record_blocked_attempt()
        return False, "This PAN number is permanently blacklisted and cannot be used for registration."
    
    # Check if PAN already exists in any user account
    existing_user = User.objects.filter(
        models.Q(pan_number=pan_number) | models.Q(professional_pan_number=pan_number)
    ).first()
    
    if existing_user:
        return False, f"This PAN number is already registered with another account. Each PAN can only be used once."
    
    return True, None

def register(request):
    """Client registration view with PAN blacklist validation"""
    if request.method == 'POST':
        # Validate PAN before proceeding with registration
        pan_number = request.POST.get('pan_number', '').strip().upper()
        if pan_number:
            is_valid, error_message = validate_pan_for_registration(pan_number)
            if not is_valid:
                messages.error(request, error_message)
                return render(request, 'dashboard/register.html')
        
        serializer = ClientRegistrationSerializer(data=request.POST)
        if serializer.is_valid():
            user = serializer.save()
            messages.success(request, 'Registration successful! Please wait for admin verification before you can create tasks.')
            return redirect('login')
        else:
            for field, errors in serializer.errors.items():
                for error in errors:
                    messages.error(request, f'{field}: {error}')
    
    return render(request, 'dashboard/register.html')

def register_professional(request):
    """Professional registration view with mandatory PAN blacklist validation"""
    if request.method == 'POST':
        # Validate PAN before proceeding with registration (mandatory for professionals)
        pan_number = request.POST.get('professional_pan_number', '').strip().upper()
        if not pan_number:
            messages.error(request, 'PAN number is mandatory for professional registration.')
            return render(request, 'dashboard/register_professional.html')
        
        is_valid, error_message = validate_pan_for_registration(pan_number)
        if not is_valid:
            messages.error(request, error_message)
            return render(request, 'dashboard/register_professional.html')
        
        serializer = ProfessionalRegistrationSerializer(data=request.POST)
        if serializer.is_valid():
            user = serializer.save()
            messages.success(request, 'Professional registration successful! Please wait for admin verification before you can access the system.')
            return redirect('login')
        else:
            for field, errors in serializer.errors.items():
                for error in errors:
                    messages.error(request, f'{field}: {error}')
    
    return render(request, 'dashboard/register_professional.html')

@login_required
def dashboard(request):
    """Role-based dashboard redirect"""
    if request.user.role == 'client':
        return client_dashboard(request)
    elif request.user.role == 'professional':
        return professional_dashboard(request)
    elif request.user.role == 'admin':
        return admin_dashboard(request)
    else:
        messages.error(request, 'Invalid user role')
        return redirect('home')

@login_required
def client_dashboard(request):
    """Client dashboard with tasks and progress including deadline calculations"""
    if request.user.role != 'client':
        return redirect('dashboard')
    
    if not request.user.is_verified:
        messages.warning(request, 'Your profile is pending admin verification.')
    
    tasks = Task.objects.filter(client=request.user).order_by('-created_at')
    
    # Add deadline calculations to each task
    for task in tasks:
        if task.due_date:
            days_diff = (task.due_date.date() - timezone.now().date()).days
            task.days_until_deadline = days_diff
        else:
            task.days_until_deadline = None
    
    paginator = Paginator(tasks, 10)
    page_number = request.GET.get('page')
    page_obj = paginator.get_page(page_number)
    
    context = {
        'tasks': page_obj,
        'total_tasks': tasks.count(),
        'completed_tasks': tasks.filter(status='completed').count(),
        'in_progress_tasks': tasks.filter(status='in_progress').count(),
    }
    return render(request, 'dashboard/client_dashboard.html', context)

@login_required
def professional_dashboard(request):
    """Professional dashboard with assigned tasks and strict access controls"""
    # Ensure user is verified professional
    if not request.user.is_verified:
        messages.warning(request, 'Your professional account is pending verification. Please wait for admin approval.')
        return redirect('home')
    
    # Get tasks assigned to this professional only
    assigned_tasks = Task.objects.filter(professional=request.user).order_by('-created_at')
    
    # Get assigned clients (unique clients from assigned tasks)
    assigned_clients = User.objects.filter(
        role='client',
        client_tasks__professional=request.user
    ).distinct()
    
    # Task statistics for assigned tasks only
    total_tasks = assigned_tasks.count()
    pending_tasks = assigned_tasks.filter(status__in=['initiated', 'docs_received']).count()
    in_progress_tasks = assigned_tasks.filter(status='in_progress').count()
    completed_tasks = assigned_tasks.filter(status='completed').count()
    
    # Recent activity for assigned tasks
    recent_activities = UserActivity.objects.filter(
        task_id__in=assigned_tasks.values_list('task_id', flat=True)
    ).order_by('-timestamp')[:10]
    
    context = {
        'tasks': assigned_tasks[:10],  # Latest 10 assigned tasks
        'assigned_clients': assigned_clients,
        'total_tasks': total_tasks,
        'pending_tasks': pending_tasks,
        'in_progress_tasks': in_progress_tasks,
        'completed_tasks': completed_tasks,
        'recent_activities': recent_activities,
        'specialization': request.user.get_specialization_display(),
        'current_workload': total_tasks - completed_tasks,
        'max_tasks': request.user.max_concurrent_tasks,
    }
    
    return render(request, 'dashboard/professional_dashboard.html', context)

@login_required
def admin_dashboard(request):
    """Enhanced admin dashboard for comprehensive user verification and task oversight"""
    if request.user.role != 'admin':
        return redirect('dashboard')
    
    # User Statistics
    total_clients = User.objects.filter(role='client').count()
    total_professionals = User.objects.filter(role='professional').count()
    total_subprofessionals = User.objects.filter(role='subprofessional').count()
    verified_clients = User.objects.filter(role='client', is_verified=True).count()
    verified_professionals = User.objects.filter(role='professional', is_verified=True).count()
    pending_client_verifications = User.objects.filter(role='client', is_verified=False).count()
    pending_professional_verifications = User.objects.filter(role='professional', is_verified=False).count()
    blacklisted_users = User.objects.filter(is_blacklisted=True).count()
    
    # Task Statistics
    total_tasks = Task.objects.count()
    unassigned_tasks = Task.objects.filter(professional__isnull=True).count()
    assigned_tasks = Task.objects.filter(professional__isnull=False).count()
    in_progress_tasks = Task.objects.filter(status__in=['initiated', 'docs_received', 'in_progress']).count()
    completed_tasks = Task.objects.filter(status='completed').count()
    
    # Recent Activities
    recent_tasks = Task.objects.all().order_by('-created_at')[:10]
    pending_users = User.objects.filter(is_verified=False).exclude(role='admin')[:10]
    
    # Professional Team Statistics
    team_leads = User.objects.filter(role='professional', is_team_lead=True).count()
    individual_professionals = User.objects.filter(role='professional', is_team_lead=False).count()
    
    context = {
        # User Statistics
        'total_clients': total_clients,
        'total_professionals': total_professionals,
        'total_subprofessionals': total_subprofessionals,
        'verified_clients': verified_clients,
        'verified_professionals': verified_professionals,
        'pending_client_verifications': pending_client_verifications,
        'pending_professional_verifications': pending_professional_verifications,
        'blacklisted_users': blacklisted_users,
        
        # Task Statistics
        'total_tasks': total_tasks,
        'unassigned_tasks': unassigned_tasks,
        'assigned_tasks': assigned_tasks,
        'in_progress_tasks': in_progress_tasks,
        'completed_tasks': completed_tasks,
        
        # Professional Team Statistics
        'team_leads': team_leads,
        'individual_professionals': individual_professionals,
        
        # Recent Data
        'recent_tasks': recent_tasks,
        'pending_users': pending_users,
    }
    return render(request, 'dashboard/admin_dashboard_vue_black.html', context)

@login_required
def admin_dashboard_vue_black_preview(request):
    """Vue Black Dashboard theme preview for admin dashboard"""
    if request.user.role != 'admin':
        return redirect('dashboard')
    
    # Use same context as regular admin dashboard for preview
    # User Statistics
    total_clients = User.objects.filter(role='client').count()
    total_professionals = User.objects.filter(role='professional').count()
    total_subprofessionals = User.objects.filter(role='subprofessional').count()
    verified_clients = User.objects.filter(role='client', is_verified=True).count()
    verified_professionals = User.objects.filter(role='professional', is_verified=True).count()
    pending_clients = User.objects.filter(role='client', is_verified=False).count()
    pending_professionals = User.objects.filter(role='professional', is_verified=False).count()
    
    # Task Statistics
    total_tasks = Task.objects.count()
    unassigned_tasks = Task.objects.filter(professional__isnull=True).count()
    assigned_tasks = Task.objects.filter(professional__isnull=False).count()
    in_progress_tasks = Task.objects.filter(status='in_progress').count()
    completed_tasks = Task.objects.filter(status='completed').count()
    
    # Recent data for preview
    recent_tasks = Task.objects.all().order_by('-created_at')[:5]
    pending_users = User.objects.filter(is_verified=False).order_by('-date_joined')[:5]
    
    context = {
        # User Statistics
        'total_clients': total_clients,
        'total_professionals': total_professionals,
        'total_subprofessionals': total_subprofessionals,
        'verified_clients': verified_clients,
        'verified_professionals': verified_professionals,
        'pending_clients': pending_clients,
        'pending_professionals': pending_professionals,
        
        # Task Statistics
        'total_tasks': total_tasks,
        'unassigned_tasks': unassigned_tasks,
        'assigned_tasks': assigned_tasks,
        'in_progress_tasks': in_progress_tasks,
        'completed_tasks': completed_tasks,
        
        # Recent Data
        'recent_tasks': recent_tasks,
        'pending_users': pending_users,
    }
    return render(request, 'dashboard/admin_dashboard_vue_black_preview.html', context)

@login_required
def create_task(request):
    """Create new task (client only)"""
    if request.user.role != 'client' or not request.user.is_verified:
        if request.headers.get('X-Requested-With') == 'XMLHttpRequest' or request.content_type == 'application/json':
            return JsonResponse({'success': False, 'message': 'You must be a verified client to create tasks.'})
        messages.error(request, 'You must be a verified client to create tasks.')
        return redirect('dashboard')
    
    if request.method == 'POST':
        # Check if it's an AJAX request
        is_ajax = request.headers.get('X-Requested-With') == 'XMLHttpRequest' or 'application/json' in request.META.get('HTTP_ACCEPT', '')
        
        serializer = TaskCreationSerializer(data=request.POST, context={'request': request})
        if serializer.is_valid():
            task = serializer.save()
            # Auto-assign to available professional
            auto_assign_professional(task)
            
            if is_ajax:
                return JsonResponse({
                    'success': True, 
                    'message': f'Task {task.task_id} created successfully! It has been assigned to a professional.',
                    'task_id': task.task_id
                })
            else:
                messages.success(request, f'Task {task.task_id} created successfully!')
                return redirect('dashboard')
        else:
            if is_ajax:
                return JsonResponse({
                    'success': False,
                    'message': 'Please correct the errors below.',
                    'errors': serializer.errors
                })
            else:
                for field, errors in serializer.errors.items():
                    for error in errors:
                        messages.error(request, f'{field}: {error}')
    
    return render(request, 'dashboard/create_task.html')

@login_required
def task_detail(request, task_id):
    """Task detail view with strict role-based access controls"""
    task = get_object_or_404(Task, task_id=task_id)
    
    # Strict role-based access control
    if request.user.role == 'client':
        # Clients can only view their own tasks
        if task.client != request.user:
            messages.error(request, 'You can only view your own tasks.')
            return redirect('dashboard')
    elif request.user.role == 'professional':
        # Professionals can only view tasks assigned to them
        if task.professional != request.user:
            messages.error(request, 'You can only view tasks assigned to you.')
            return redirect('dashboard')
        # Also check if professional is verified
        if not request.user.is_verified:
            messages.error(request, 'Your account is pending verification.')
            return redirect('dashboard')
    elif request.user.role != 'admin':
        # Only admin, assigned professional, or task owner can view
        messages.error(request, 'Access denied.')
        return redirect('dashboard')
    
    # Get comments for this task (show all comments to both clients and professionals for better collaboration)
    comments = Comment.objects.filter(task=task).order_by('timestamp')
    
    # Get documents for this task (professionals can access assigned client documents)
    documents = Document.objects.filter(task=task).order_by('-uploaded_at')
    
    # Check if professional can request documents
    can_request_documents = (
        request.user.role == 'professional' and 
        task.professional == request.user and
        task.status in ['initiated', 'docs_received', 'in_progress']
    )
    
    context = {
        'task': task,
        'comments': comments,
        'documents': documents,
        'status_choices': Task.STATUS_CHOICES,
        'can_request_documents': can_request_documents,
        'is_assigned_professional': request.user.role == 'professional' and task.professional == request.user,
        'is_task_owner': request.user.role == 'client' and task.client == request.user,
    }
    
    return render(request, 'dashboard/task_detail.html', context)

@login_required
def update_task_status(request, task_id):
    """Update task status (professional/admin only)"""
    task = get_object_or_404(Task, task_id=task_id)
    
    if request.user.role not in ['professional', 'admin']:
        return JsonResponse({'error': 'Permission denied'}, status=403)
    
    if request.user.role == 'professional' and task.professional != request.user:
        return JsonResponse({'error': 'You can only update tasks assigned to you'}, status=403)
    
    new_status = request.POST.get('status')
    if new_status in dict(Task.STATUS_CHOICES):
        task.status = new_status
        task.save()
        
        # Add system comment about status change
        Comment.objects.create(
            task=task,
            user=request.user,
            content=f"Task status updated to: {task.get_status_display()}"
        )
        
        return JsonResponse({
            'success': True,
            'new_status': task.get_status_display(),
            'progress': task.get_progress_percentage()
        })
    
    return JsonResponse({'error': 'Invalid status'}, status=400)

@login_required
@require_http_methods(["POST"])
def add_comment(request, task_id):
    """Add comment to task"""
    task = get_object_or_404(Task, task_id=task_id)
    
    # Check permissions
    if request.user.role == 'client' and task.client != request.user:
        return JsonResponse({'error': 'Permission denied'}, status=403)
    elif request.user.role == 'professional' and task.professional != request.user:
        return JsonResponse({'error': 'Permission denied'}, status=403)
    
    content = request.POST.get('content', '').strip()
    if content:
        comment = Comment.objects.create(
            task=task,
            user=request.user,
            content=content
        )
        return JsonResponse({
            'success': True,
            'comment': {
                'user_display_name': comment.get_user_display_name(),
                'content': comment.content,
                'timestamp': comment.timestamp.strftime('%Y-%m-%d %H:%M')
            }
        })
    
    return JsonResponse({'error': 'Comment content is required'}, status=400)

@login_required
@require_http_methods(["POST"])
def verify_user(request, user_id):
    """Verify user (admin only)"""
    if request.user.role != 'admin':
        return JsonResponse({'error': 'Permission denied'}, status=403)
    
    user = get_object_or_404(User, id=user_id)
    user.is_verified = True
    user.save()
    
    messages.success(request, f'User {user.username} has been verified.')
    return JsonResponse({'success': True})

@login_required
def custom_logout(request):
    """Custom logout view with activity logging"""
    if request.method == 'POST':
        user = request.user
        
        # Log logout activity
        UserActivity.objects.create(
            user=user,
            activity_type='logout',
            description=f'User {user.username} logged out'
        )
        
        # Perform logout
        logout(request)
        
        # Add success message
        messages.success(request, 'You have been successfully logged out.')
        
        # Redirect to home page
        return redirect('home')
    else:
        # For GET requests, redirect to dashboard
        return redirect('dashboard')

@require_http_methods(["POST"])
@login_required
def quick_task_update(request, task_id):
    """Quick task status update via HTMX"""
    try:
        task = get_object_or_404(Task, task_id=task_id)
        
        # Check permissions
        if request.user.role not in ['admin', 'professional'] and task.client != request.user:
            return HttpResponse('Unauthorized', status=403)
        
        new_status = request.POST.get('status')
        if new_status and new_status in dict(Task.STATUS_CHOICES):
            old_status = task.status
            task.status = new_status
            task.save()
            
            # Log activity
            UserActivity.objects.create(
                user=request.user,
                activity_type='status_changed',
                task_id=task_id,
                description=f'Status changed from {old_status} to {new_status}'
            )
            
            # Return updated row HTML
            context = {
                'task': task,
                'user': request.user
            }
            return render(request, 'dashboard/partials/task_row.html', context)
        
        return HttpResponse('Invalid status', status=400)
        
    except Exception as e:
        return HttpResponse(f'Error: {str(e)}', status=500)

def auto_assign_professional(task):
    """Auto-assign task to available professional based on specialization and free/busy status"""
    from django.db.models import Count, Q, F
    
    # Get professionals who can handle this task type and are verified
    base_professionals = User.objects.filter(
        role='professional',
        is_verified=True,
        professional_availability=True,
        is_blacklisted=False
    ).filter(
        Q(specialization=task.task_type) | Q(specialization='all')
    )
    
    # First, try to find free professionals (less than 5 active tasks)
    free_professionals = []
    for prof in base_professionals:
        if prof.is_free():
            free_professionals.append((prof, prof.get_active_tasks_count()))
    
    if free_professionals:
        # Sort by current workload (ascending) and assign to least loaded
        free_professionals.sort(key=lambda x: x[1])
        selected_professional = free_professionals[0][0]
        
        task.professional = selected_professional
        task.save()
        
        # Log assignment activity
        UserActivity.objects.create(
            user=selected_professional,
            activity_type='task_assigned',
            task_id=task.task_id,
            description=f'Task {task.task_id} auto-assigned to {selected_professional.code} (Free professional)'
        )
        
        # Log for client
        UserActivity.objects.create(
            user=task.client,
            activity_type='task_assigned',
            task_id=task.task_id,
            description=f'Professional {selected_professional.code} assigned to your task'
        )
        
        return selected_professional
    
    # If no free professionals, log that task is waiting
    UserActivity.objects.create(
        user=task.client,
        activity_type='task_pending',
        task_id=task.task_id,
        description=f'Task {task.task_id} is waiting for professional assignment (all professionals are busy)'
    )
    
    return None

def check_and_assign_unassigned_tasks():
    """Check for unassigned tasks and assign them to free professionals"""
    from tasks.models import Task
    
    # Get all unassigned tasks
    unassigned_tasks = Task.objects.filter(
        professional__isnull=True,
        status='initiated'
    ).order_by('created_at')
    
    assignments_made = 0
    
    for task in unassigned_tasks:
        assigned_professional = auto_assign_professional(task)
        if assigned_professional:
            assignments_made += 1
            print(f"Assigned task {task.task_id} to professional {assigned_professional.code}")
        else:
            print(f"No free professionals available for task {task.task_id}")
    
    return assignments_made

@login_required
def trigger_task_assignment(request):
    """Admin view to manually trigger assignment of unassigned tasks"""
    if request.user.role != 'admin':
        return JsonResponse({'error': 'Access denied'}, status=403)
    
    if request.method == 'POST':
        assignments_made = check_and_assign_unassigned_tasks()
        return JsonResponse({
            'success': True,
            'assignments_made': assignments_made,
            'message': f'Successfully assigned {assignments_made} tasks to free professionals'
        })
    
    return JsonResponse({'error': 'Invalid request method'}, status=400)

# ===== ADMIN MANAGEMENT VIEWS =====

@login_required
def admin_task_assignment(request):
    """Admin view for manual task assignment to professionals"""
    if request.user.role != 'admin':
        messages.error(request, 'Access denied.')
        return redirect('dashboard')
    
    # Get all tasks and professionals for assignment interface
    all_tasks = Task.objects.all().order_by('-created_at')
    unassigned_tasks = Task.objects.filter(professional__isnull=True).order_by('-created_at')
    all_professionals = User.objects.filter(role='professional', is_verified=True).order_by('first_name', 'last_name')
    
    # Add pagination for tasks
    paginator = Paginator(all_tasks, 20)
    page_number = request.GET.get('page')
    page_obj = paginator.get_page(page_number)
    
    context = {
        'all_tasks': page_obj,
        'unassigned_tasks': unassigned_tasks,
        'professionals': all_professionals,
        'total_tasks': all_tasks.count(),
        'unassigned_count': unassigned_tasks.count(),
    }
    return render(request, 'dashboard/admin_task_assignment.html', context)

@login_required
@require_http_methods(["POST"])
def assign_task_to_professional(request, task_id):
    """Admin action to manually assign a task to a specific professional with deadline"""
    if request.user.role != 'admin':
        return JsonResponse({'error': 'Access denied'}, status=403)
    
    task = get_object_or_404(Task, task_id=task_id)
    
    # Handle both form data and JSON data
    if request.content_type == 'application/json':
        data = json.loads(request.body)
        professional_id = data.get('professional_id')
        deadline = data.get('deadline')
    else:
        professional_id = request.POST.get('professional_id')
        deadline = request.POST.get('deadline')
    
    if not professional_id:
        return JsonResponse({'error': 'Professional ID is required'}, status=400)
    
    if not deadline:
        return JsonResponse({'error': 'Deadline is required'}, status=400)
    
    # Validate and parse deadline
    try:
        from datetime import datetime
        deadline_dt = datetime.fromisoformat(deadline.replace('T', ' '))
        
        # Ensure deadline is in the future
        if deadline_dt <= timezone.now():
            return JsonResponse({'error': 'Deadline must be in the future'}, status=400)
            
    except (ValueError, TypeError) as e:
        return JsonResponse({'error': 'Invalid deadline format'}, status=400)
    
    try:
        professional = User.objects.get(id=professional_id, role='professional', is_verified=True)
    except User.DoesNotExist:
        return JsonResponse({'error': 'Professional not found or not verified'}, status=404)
    
    # Check if professional is available (not exceeding max concurrent tasks)
    if hasattr(professional, 'max_concurrent_tasks') and professional.max_concurrent_tasks:
        current_tasks = Task.objects.filter(
            professional=professional,
            status__in=['initiated', 'docs_received', 'in_progress', 'deliverables_ready']
        ).count()
        
        if current_tasks >= professional.max_concurrent_tasks:
            return JsonResponse({
                'error': f'Professional {professional.code} has reached maximum concurrent tasks ({professional.max_concurrent_tasks})'
            }, status=400)
    
    # Store previous professional for activity logging
    previous_professional = task.professional
    
    # Assign task to professional and set deadline
    task.professional = professional
    task.due_date = deadline_dt
    task.save()
    
    # Calculate days until deadline for notification
    days_until_deadline = (deadline_dt - timezone.now()).days
    deadline_urgency = 'urgent' if days_until_deadline <= 3 else 'medium' if days_until_deadline <= 7 else 'low'
    
    # Create notification for professional about new task assignment with deadline
    from .models import AdminNotification
    AdminNotification.objects.create(
        recipient=professional,
        title=f'New Task Assigned: {task.task_id}',
        message=f'You have been assigned task {task.task_id} by admin. Deadline: {deadline_dt.strftime("%B %d, %Y at %I:%M %p")}. Time remaining: {days_until_deadline} days.',
        notification_type='task_assignment',
        priority=deadline_urgency,
        related_task_id=task.task_id,
        created_by=request.user
    )
    
    # Log activity for admin
    UserActivity.objects.create(
        user=request.user,
        activity_type='task_assigned',
        task_id=task.task_id,
        description=f'Manually assigned task {task.task_id} to professional {professional.code}'
    )
    
    # Log activity for professional
    UserActivity.objects.create(
        user=professional,
        activity_type='task_received',
        task_id=task.task_id,
        description=f'Task {task.task_id} assigned by admin'
    )
    
    # Log activity for client
    UserActivity.objects.create(
        user=task.client,
        activity_type='task_assigned',
        task_id=task.task_id,
        description=f'Task {task.task_id} assigned to professional {professional.code}'
    )
    
    # If task was reassigned, log for previous professional
    if previous_professional and previous_professional != professional:
        UserActivity.objects.create(
            user=previous_professional,
            activity_type='task_reassigned',
            task_id=task.task_id,
            description=f'Task {task.task_id} reassigned to another professional'
        )
    
    messages.success(request, f'Task {task.task_id} successfully assigned to {professional.code} with deadline {deadline_dt.strftime("%B %d, %Y")}')
    
    return JsonResponse({
        'success': True,
        'message': f'Task assigned to {professional.code} with deadline {deadline_dt.strftime("%B %d, %Y at %I:%M %p")}',
        'professional_name': f'{professional.first_name} {professional.last_name}' if professional.first_name else professional.username,
        'professional_code': professional.code,
        'deadline': deadline_dt.isoformat(),
        'days_remaining': days_until_deadline
    })

@login_required
@require_http_methods(["POST"])
def unassign_task(request, task_id):
    """Admin action to unassign a task from a professional"""
    if request.user.role != 'admin':
        return JsonResponse({'error': 'Access denied'}, status=403)
    
    task = get_object_or_404(Task, task_id=task_id)
    
    if not task.professional:
        return JsonResponse({'error': 'Task is not currently assigned'}, status=400)
    
    previous_professional = task.professional
    
    # Unassign task
    task.professional = None
    task.save()
    
    # Log activity for admin
    UserActivity.objects.create(
        user=request.user,
        activity_type='task_unassigned',
        task_id=task.task_id,
        description=f'Unassigned task {task.task_id} from professional {previous_professional.code}'
    )
    
    # Log activity for professional
    UserActivity.objects.create(
        user=previous_professional,
        activity_type='task_unassigned',
        task_id=task.task_id,
        description=f'Task {task.task_id} unassigned by admin'
    )
    
    # Log activity for client
    UserActivity.objects.create(
        user=task.client,
        activity_type='task_unassigned',
        task_id=task.task_id,
        description=f'Task {task.task_id} unassigned, will be reassigned soon'
    )
    
    messages.success(request, f'Task {task.task_id} unassigned from {previous_professional.code}')
    
    return JsonResponse({
        'success': True,
        'message': f'Task unassigned from {previous_professional.code}'
    })

@login_required
def admin_document_verification(request):
    """Admin view for document verification management"""
    if request.user.role != 'admin':
        messages.error(request, 'Access denied. Admin privileges required.')
        return redirect('dashboard')
    
    # Get all pending documents
    pending_documents = Document.objects.filter(verification_status='pending').order_by('-uploaded_at')
    
    # Filter by status if requested
    status_filter = request.GET.get('status', 'pending')
    if status_filter != 'all':
        pending_documents = pending_documents.filter(verification_status=status_filter)
    
    context = {
        'documents': pending_documents,
        'status_filter': status_filter,
        'status_choices': Document.VERIFICATION_STATUS_CHOICES,
    }
    
    return render(request, 'dashboard/admin_document_verification.html', context)

@login_required
@require_http_methods(["POST"])
def verify_document(request, document_id):
    """Admin action to verify/reject documents"""
    if request.user.role != 'admin':
        return JsonResponse({'error': 'Access denied'}, status=403)
    
    document = get_object_or_404(Document, id=document_id)
    action = request.POST.get('action')
    feedback = request.POST.get('feedback', '')
    
    if action in ['approved', 'rejected', 'requires_resubmission']:
        document.verification_status = action
        document.verified_by = request.user
        document.verified_at = timezone.now()
        document.admin_feedback = feedback
        document.save()
        
        # Log activity
        UserActivity.objects.create(
            user=request.user,
            activity_type='document_verified',
            task_id=document.task.task_id,
            description=f'Document {document.filename} {action} for task {document.task.task_id}'
        )
        
        # Notify document uploader
        UserActivity.objects.create(
            user=document.uploaded_by,
            activity_type='document_status_update',
            task_id=document.task.task_id,
            description=f'Your document {document.filename} has been {action}'
        )
        
        messages.success(request, f'Document {action} successfully.')
        return JsonResponse({'success': True, 'status': action})
    
    return JsonResponse({'error': 'Invalid action'}, status=400)

@login_required
def admin_user_management(request):
    """Admin view for user management and blacklisting"""
    if request.user.role != 'admin':
        messages.error(request, 'Access denied. Admin privileges required.')
        return redirect('dashboard')
    
    # Get all users with filters
    users = User.objects.all().order_by('-created_at')
    
    role_filter = request.GET.get('role', 'all')
    status_filter = request.GET.get('status', 'all')
    
    if role_filter != 'all':
        users = users.filter(role=role_filter)
    
    if status_filter == 'blacklisted':
        users = users.filter(is_blacklisted=True)
    elif status_filter == 'unverified':
        users = users.filter(is_verified=False)
    elif status_filter == 'active':
        users = users.filter(is_verified=True, is_blacklisted=False)
    
    context = {
        'users': users,
        'role_filter': role_filter,
        'status_filter': status_filter,
        'role_choices': User.ROLE_CHOICES,
    }
    
    return render(request, 'dashboard/admin_user_management.html', context)

@login_required
@require_http_methods(["POST"])
def blacklist_user(request, user_id):
    """Admin action to blacklist/unblacklist users"""
    if request.user.role != 'admin':
        return JsonResponse({'error': 'Access denied'}, status=403)
    
    user = get_object_or_404(User, id=user_id)
    action = request.POST.get('action')
    reason = request.POST.get('reason', '')
    
    if action == 'blacklist':
        user.is_blacklisted = True
        user.blacklist_reason = reason
        user.blacklisted_by = request.user
        user.blacklisted_at = timezone.now()
        user.professional_availability = False  # Make unavailable for assignments
        user.save()
        
        # Log activity
        UserActivity.objects.create(
            user=request.user,
            activity_type='user_blacklisted',
            description=f'User {user.code} blacklisted. Reason: {reason}'
        )
        
        messages.success(request, f'User {user.code} has been blacklisted.')
        
    elif action == 'unblacklist':
        user.is_blacklisted = False
        user.blacklist_reason = None
        user.blacklisted_by = None
        user.blacklisted_at = None
        if user.role == 'professional':
            user.professional_availability = True  # Make available again
        user.save()
        
        # Log activity
        UserActivity.objects.create(
            user=request.user,
            activity_type='user_unblacklisted',
            description=f'User {user.code} removed from blacklist'
        )
        
        messages.success(request, f'User {user.code} has been removed from blacklist.')
    
    return JsonResponse({'success': True, 'action': action})

@login_required
def professional_ratings_view(request):
    """View for managing professional ratings and feedback"""
    if request.user.role not in ['admin', 'professional']:
        messages.error(request, 'Access denied.')
        return redirect('dashboard')
    
    if request.user.role == 'professional':
        # Professional can only see their own ratings
        ratings = ProfessionalRating.objects.filter(professional=request.user).order_by('-created_at')
    else:
        # Admin can see all ratings
        ratings = ProfessionalRating.objects.all().order_by('-created_at')
    
    context = {
        'ratings': ratings,
        'is_admin': request.user.role == 'admin',
    }
    
    return render(request, 'dashboard/professional_ratings.html', context)

@login_required
@require_http_methods(["POST"])
def rate_professional(request, task_id):
    """Client action to rate professional after task completion"""
    task = get_object_or_404(Task, task_id=task_id)
    
    # Check if client can rate (task completed and is task owner)
    if request.user != task.client:
        return JsonResponse({'error': 'You can only rate professionals for your own tasks'}, status=403)
    
    if task.status != 'completed':
        return JsonResponse({'error': 'You can only rate after task completion'}, status=400)
    
    if not task.professional:
        return JsonResponse({'error': 'No professional assigned to this task'}, status=400)
    
    # Check if already rated
    if hasattr(task, 'rating'):
        return JsonResponse({'error': 'You have already rated this professional for this task'}, status=400)
    
    rating_value = int(request.POST.get('rating', 0))
    feedback = request.POST.get('feedback', '')
    
    if rating_value < 1 or rating_value > 5:
        return JsonResponse({'error': 'Rating must be between 1 and 5'}, status=400)
    
    # Create rating
    rating = ProfessionalRating.objects.create(
        task=task,
        client=request.user,
        professional=task.professional,
        rating=rating_value,
        feedback=feedback
    )
    
    # Log activity
    UserActivity.objects.create(
        user=request.user,
        activity_type='professional_rated',
        task_id=task.task_id,
        description=f'Rated professional {task.professional.code} - {rating_value} stars'
    )
    
    UserActivity.objects.create(
        user=task.professional,
        activity_type='rating_received',
        task_id=task.task_id,
        description=f'Received {rating_value} star rating from client {request.user.code}'
    )
    
    messages.success(request, 'Thank you for rating the professional!')
    return JsonResponse({'success': True, 'rating': rating_value})

@require_http_methods(["POST"])
def check_username_availability(request):
    """API endpoint to check if username is available"""
    import json
    from django.http import JsonResponse
    from users.models import User
    
    try:
        data = json.loads(request.body)
        username = data.get('username', '').strip()
        
        if not username:
            return JsonResponse({'available': False, 'message': 'Username is required'})
        
        if len(username) < 3:
            return JsonResponse({'available': False, 'message': 'Username must be at least 3 characters'})
        
        # Check if username exists
        exists = User.objects.filter(username=username).exists()
        
        return JsonResponse({
            'available': not exists,
            'message': 'Username is available' if not exists else 'Username is already taken'
        })
        
    except json.JSONDecodeError:
        return JsonResponse({'available': False, 'message': 'Invalid request format'})
    except Exception as e:
        return JsonResponse({'available': False, 'message': 'Error checking username availability'})

# ===== ADMIN DASHBOARD API ENDPOINTS =====

@login_required
def admin_get_clients_data(request):
    """API endpoint to get detailed client data for admin dashboard table"""
    if request.user.role != 'admin':
        return JsonResponse({'error': 'Unauthorized'}, status=403)
    
    clients = User.objects.filter(role='client').select_related().order_by('-date_joined')
    
    clients_data = []
    for client in clients:
        # Get client's task statistics
        client_tasks = Task.objects.filter(client=client)
        total_tasks = client_tasks.count()
        completed_tasks = client_tasks.filter(status='completed').count()
        in_progress_tasks = client_tasks.filter(status__in=['initiated', 'docs_received', 'in_progress']).count()
        
        # Get detailed assignment information for client's tasks
        assigned_professionals = []
        assignment_details = []
        unassigned_tasks = client_tasks.filter(professional__isnull=True).count()
        
        for task in client_tasks.filter(professional__isnull=False):
            prof = task.professional
            prof_code = prof.code or f"PR{prof.id:04d}"
            prof_name = f"{prof.first_name} {prof.last_name}".strip() or prof.username
            
            # Check if this is a subprofessional task
            subprof_info = None
            if hasattr(task, 'assigned_subprofessional') and task.assigned_subprofessional:
                subprof = task.assigned_subprofessional
                subprof_code = subprof.code or f"SP{subprof.id:04d}"
                subprof_name = f"{subprof.first_name} {subprof.last_name}".strip() or subprof.username
                subprof_info = {
                    'code': subprof_code,
                    'name': subprof_name,
                    'dashboard_url': '/dashboard/professional/'  # Subprofs use same dashboard
                }
            
            assignment_info = {
                'professional_code': prof_code,
                'professional_name': prof_name,
                'professional_dashboard_url': '/dashboard/professional/',
                'subprofessional': subprof_info,
                'task_id': task.id,
                'task_status': task.status
            }
            
            # Avoid duplicates
            prof_key = f"{prof_code}_{task.id}"
            if prof_key not in [a.get('key') for a in assignment_details]:
                assignment_info['key'] = prof_key
                assignment_details.append(assignment_info)
                
                prof_display = f"{prof_code} ({prof_name})"
                if prof_display not in assigned_professionals:
                    assigned_professionals.append(prof_display)
        
        # Create assignment status summary
        if total_tasks == 0:
            assignment_status = "No tasks"
        elif not assigned_professionals and unassigned_tasks > 0:
            assignment_status = "All unassigned"
        elif assigned_professionals and unassigned_tasks > 0:
            assignment_status = f"{len(assigned_professionals)} assigned, {unassigned_tasks} unassigned"
        elif assigned_professionals:
            assignment_status = f"{len(assigned_professionals)} professional(s) assigned"
        else:
            assignment_status = "Unassigned"
        
        clients_data.append({
            'id': client.id,
            'username': client.username,
            'client_code': f"CL{client.id:04d}",  # Generate client code
            'email': client.email,
            'full_name': f"{client.first_name} {client.last_name}".strip() or 'N/A',
            'phone': client.phone or 'N/A',
            'pan_number': client.pan_number or 'N/A',
            'aadhar_number': client.aadhar_number or 'N/A',
            'is_verified': client.is_verified,
            'is_blacklisted': client.is_blacklisted,
            'date_joined': client.date_joined.strftime('%Y-%m-%d'),
            'last_login': client.last_login.strftime('%Y-%m-%d %H:%M') if client.last_login else 'Never',
            'total_tasks': total_tasks,
            'completed_tasks': completed_tasks,
            'in_progress_tasks': in_progress_tasks,
            'assigned_professionals': assigned_professionals,
            'assignment_details': assignment_details,  # Detailed assignment info for rendering
            'unassigned_tasks': unassigned_tasks,
            'assignment_status': assignment_status,
            'dashboard_url': f'/dashboard/client/',  # Client dashboard URL
            'status': 'Blacklisted' if client.is_blacklisted else ('Verified' if client.is_verified else 'Pending Verification')
        })
    
    return JsonResponse({'clients': clients_data})

@login_required
def admin_get_professionals_data(request):
    """API endpoint to get detailed professional data for admin dashboard table"""
    if request.user.role != 'admin':
        return JsonResponse({'error': 'Unauthorized'}, status=403)
    
    professionals = User.objects.filter(role='professional').select_related().order_by('-date_joined')
    
    professionals_data = []
    for professional in professionals:
        # Get professional's task statistics
        prof_tasks = Task.objects.filter(professional=professional)
        total_assigned = prof_tasks.count()
        completed_tasks = prof_tasks.filter(status='completed').count()
        in_progress_tasks = prof_tasks.filter(status__in=['initiated', 'docs_received', 'in_progress']).count()
        
        # Get team information
        team_members = User.objects.filter(main_professional=professional).count() if professional.is_team_lead else 0
        team_type = 'Team Lead' if professional.is_team_lead else ('Team Member' if professional.main_professional else 'Individual')
        
        # Get detailed assignment information
        assigned_clients = []
        assignment_details = []
        for task in prof_tasks.filter(status__in=['initiated', 'docs_received', 'in_progress']):
            client_code = f"CL{task.client.id:04d}"
            client_name = f"{task.client.first_name} {task.client.last_name}".strip() or task.client.username
            
            assignment_info = {
                'client_code': client_code,
                'client_name': client_name,
                'client_dashboard_url': '/dashboard/client/',
                'task_id': task.id,
                'task_status': task.status,
                'task_type': task.task_type
            }
            
            assignment_details.append(assignment_info)
            
            client_display = f"{client_code} ({client_name})"
            if client_display not in assigned_clients:
                assigned_clients.append(client_display)
        
        assignment_status = "No active tasks" if not assigned_clients else f"{len(assigned_clients)} Active Client(s)"
        
        # Team information display
        team_info = team_type
        if professional.is_team_lead and team_members > 0:
            team_info += f" ({team_members} members)"
        elif professional.main_professional:
            team_info += f" under {professional.main_professional.code or professional.main_professional.username}"
        
        professionals_data.append({
            'id': professional.id,
            'username': professional.username,
            'email': professional.email,
            'full_name': f"{professional.first_name} {professional.last_name}".strip() or 'N/A',
            'professional_code': professional.code or 'N/A',
            'phone': professional.phone or 'N/A',
            'pan_number': professional.pan_number or 'N/A',
            'aadhar_number': professional.aadhar_number or 'N/A',
            'specialization': professional.specialization or 'N/A',
            'experience_years': professional.experience_years or 0,
            'qualification': professional.qualification or 'N/A',
            'license_number': professional.license_number or 'N/A',
            'is_verified': professional.is_verified,
            'is_blacklisted': professional.is_blacklisted,
            'is_available': professional.professional_availability,
            'max_concurrent_tasks': professional.max_concurrent_tasks or 5,
            'date_joined': professional.date_joined.strftime('%Y-%m-%d'),
            'last_login': professional.last_login.strftime('%Y-%m-%d %H:%M') if professional.last_login else 'Never',
            'total_assigned': total_assigned,
            'completed_tasks': completed_tasks,
            'in_progress_tasks': in_progress_tasks,
            'assigned_clients': assigned_clients,
            'assignment_details': assignment_details,  # Detailed assignment info for rendering
            'assignment_status': assignment_status,
            'team_type': team_type,
            'team_info': team_info,
            'team_members': team_members,
            'main_professional': professional.main_professional.username if professional.main_professional else 'N/A',
            'dashboard_url': f'/dashboard/professional/',  # Professional dashboard URL
            'status': 'Blacklisted' if professional.is_blacklisted else ('Verified' if professional.is_verified else 'Pending Verification'),
            'availability': 'Available' if professional.professional_availability else 'Unavailable'
        })
    
    return JsonResponse({'professionals': professionals_data})

@login_required
def admin_verify_user(request):
    """API endpoint to verify users (admin only)"""
    if request.user.role != 'admin':
        return JsonResponse({'error': 'Unauthorized'}, status=403)
    
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)
    
    try:
        data = json.loads(request.body)
        user_id = data.get('user_id')
        user_type = data.get('user_type')
        
        user = User.objects.get(id=user_id)
        
        # Verify the user
        user.is_verified = True
        user.save()
        
        # Log the verification activity
        UserActivity.objects.create(
            user=user,
            activity_type='verification',
            description=f'User verified by admin {request.user.username}'
        )
        
        return JsonResponse({
            'success': True,
            'message': f'{user_type.title()} "{user.username}" has been verified successfully.'
        })
        
    except User.DoesNotExist:
        return JsonResponse({'error': 'User not found'}, status=404)
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON data'}, status=400)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)

@login_required
def admin_toggle_blacklist(request):
    """API endpoint to toggle user blacklist status (admin only)"""
    if request.user.role != 'admin':
        return JsonResponse({'error': 'Unauthorized'}, status=403)
    
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)
    
    try:
        data = json.loads(request.body)
        user_id = data.get('user_id')
        user_type = data.get('user_type')
        blacklist = data.get('blacklist', False)
        
        user = User.objects.get(id=user_id)
        action = 'blacklisted' if blacklist else 'removed from blacklist'
        
        # Update user blacklist status and deactivate account
        user.is_blacklisted = blacklist
        if blacklist:
            # Deactivate account - user cannot login
            user.is_active = False
            user.blacklisted_by = request.user
            user.blacklisted_at = timezone.now()
            user.blacklist_reason = data.get('reason', 'Blacklisted by admin')
        else:
            # Reactivate account when unblacklisting
            user.is_active = True
            user.blacklisted_by = None
            user.blacklisted_at = None
            user.blacklist_reason = None
        user.save()
        
        affected_users = [user.username]
        affected_pans = []
        
        # Add user's PAN to permanent blacklist when blacklisting
        if blacklist:
            user_pan = user.professional_pan_number or user.pan_number
            if user_pan:
                blacklisted_pan, created = BlacklistedPAN.blacklist_pan(
                    pan_number=user_pan,
                    reason=data.get('reason', 'User blacklisted by admin'),
                    blacklisted_by_user=request.user,
                    original_user=user
                )
                affected_pans.append(user_pan)
        
        # If blacklisting a professional, also blacklist their entire team
        if user.role == 'professional' and user.is_team_lead and blacklist:
            team_members = User.objects.filter(main_professional=user)
            for member in team_members:
                member.is_blacklisted = blacklist
                member.is_active = False if blacklist else True
                if blacklist:
                    member.blacklisted_by = request.user
                    member.blacklisted_at = timezone.now()
                    member.blacklist_reason = f'Team member blacklisted due to team lead blacklist'
                else:
                    member.blacklisted_by = None
                    member.blacklisted_at = None
                    member.blacklist_reason = None
                member.save()
                affected_users.append(member.username)
                
                # Add team member's PAN to blacklist
                if blacklist:
                    member_pan = member.professional_pan_number or member.pan_number
                    if member_pan:
                        BlacklistedPAN.blacklist_pan(
                            pan_number=member_pan,
                            reason=f'Team member blacklisted due to team lead blacklist',
                            blacklisted_by_user=request.user,
                            original_user=member
                        )
                        affected_pans.append(member_pan)
                
                # Log team member blacklist activity
                UserActivity.objects.create(
                    user=member,
                    activity_type='blacklist',
                    description=f'Team member {action} due to team lead blacklist by admin {request.user.username}'
                )
        
        # Log the main user blacklist activity
        UserActivity.objects.create(
            user=user,
            activity_type='blacklist',
            description=f'User {action} by admin {request.user.username}'
        )
        
        message = f'{user_type.title()} "{user.username}" has been {action}.'
        if len(affected_users) > 1:
            message += f' Also affected: {", ".join(affected_users[1:])}'
        if blacklist and affected_pans:
            message += f' PANs permanently blacklisted: {", ".join(affected_pans)}'
        
        return JsonResponse({
            'success': True,
            'message': message,
            'affected_users': affected_users,
            'affected_pans': affected_pans
        })
        
    except User.DoesNotExist:
        return JsonResponse({'error': 'User not found'}, status=404)
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON data'}, status=400)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)

@login_required
def admin_get_notifications(request):
    """API endpoint to get admin notifications with pagination"""
    if request.user.role != 'admin':
        return JsonResponse({'error': 'Unauthorized'}, status=403)
    
    try:
        from users.models import Notification
        
        # Get pagination parameters
        page = int(request.GET.get('page', 1))
        per_page = int(request.GET.get('per_page', 10))
        show_read = request.GET.get('show_read', 'true').lower() == 'true'
        
        # Build queryset
        notifications = Notification.objects.all()
        
        if not show_read:
            notifications = notifications.filter(is_read=False)
        
        # Get total count
        total_count = notifications.count()
        unread_count = Notification.objects.filter(is_read=False).count()
        
        # Apply pagination
        start = (page - 1) * per_page
        end = start + per_page
        notifications = notifications[start:end]
        
        # Serialize notifications
        notifications_data = []
        for notification in notifications:
            notifications_data.append({
                'id': notification.id,
                'type': notification.notification_type,
                'type_display': notification.get_notification_type_display(),
                'title': notification.title,
                'message': notification.message,
                'priority': notification.priority,
                'priority_class': notification.get_priority_badge_class(),
                'icon': notification.get_type_icon(),
                'is_read': notification.is_read,
                'created_at': notification.created_at.strftime('%Y-%m-%d %H:%M'),
                'related_user': {
                    'id': notification.related_user.id,
                    'username': notification.related_user.username,
                    'code': notification.related_user.code,
                    'role': notification.related_user.role
                } if notification.related_user else None,
                'related_task_id': notification.related_task_id,
                'additional_data': notification.additional_data,
                'time_ago': get_time_ago(notification.created_at)
            })
        
        return JsonResponse({
            'notifications': notifications_data,
            'pagination': {
                'page': page,
                'per_page': per_page,
                'total_count': total_count,
                'has_next': end < total_count,
                'has_prev': page > 1
            },
            'unread_count': unread_count
        })
        
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)

@login_required
def admin_mark_notification_read(request):
    """API endpoint to mark notification as read"""
    if request.user.role != 'admin':
        return JsonResponse({'error': 'Unauthorized'}, status=403)
    
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)
    
    try:
        from users.models import Notification
        import json
        
        data = json.loads(request.body)
        notification_id = data.get('notification_id')
        
        if notification_id == 'all':
            # Mark all notifications as read
            Notification.objects.filter(is_read=False).update(
                is_read=True,
                read_at=timezone.now()
            )
            return JsonResponse({
                'success': True,
                'message': 'All notifications marked as read'
            })
        else:
            # Mark specific notification as read
            notification = Notification.objects.get(id=notification_id)
            notification.mark_as_read()
            return JsonResponse({
                'success': True,
                'message': 'Notification marked as read'
            })
            
    except Notification.DoesNotExist:
        return JsonResponse({'error': 'Notification not found'}, status=404)
    except json.JSONDecodeError:
        return JsonResponse({'error': 'Invalid JSON data'}, status=400)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)

def get_time_ago(datetime_obj):
    """Helper function to get human-readable time ago"""
    from django.utils import timezone
    from datetime import timedelta
    
    now = timezone.now()
    diff = now - datetime_obj
    
    if diff < timedelta(minutes=1):
        return 'Just now'
    elif diff < timedelta(hours=1):
        minutes = int(diff.total_seconds() / 60)
        return f'{minutes} minute{"s" if minutes != 1 else ""} ago'
    elif diff < timedelta(days=1):
        hours = int(diff.total_seconds() / 3600)
        return f'{hours} hour{"s" if hours != 1 else ""} ago'
    elif diff < timedelta(days=7):
        days = diff.days
        return f'{days} day{"s" if days != 1 else ""} ago'
    else:
        return datetime_obj.strftime('%b %d, %Y')

@login_required
def admin_get_tasks_data(request):
    """API endpoint to get detailed task data for admin dashboard table"""
    if request.user.role != 'admin':
        return JsonResponse({'error': 'Unauthorized'}, status=403)
    
    tasks = Task.objects.all().select_related('client', 'professional').order_by('-created_at')
    
    tasks_data = []
    for task in tasks:
        # Calculate task duration
        duration_days = (timezone.now().date() - task.created_at.date()).days
        
        tasks_data.append({
            'id': task.id,
            'task_id': task.task_id,
            'client_name': f"{task.client.first_name} {task.client.last_name}".strip() or task.client.username,
            'client_username': task.client.username,
            'professional_name': f"{task.professional.first_name} {task.professional.last_name}".strip() if task.professional else 'Unassigned',
            'professional_username': task.professional.username if task.professional else 'N/A',
            'professional_code': task.professional.code if task.professional else 'N/A',
            'service_type': task.service_type,
            'status': task.status,
            'status_display': task.get_status_display(),
            'priority': task.priority,
            'created_at': task.created_at.strftime('%Y-%m-%d %H:%M'),
            'updated_at': task.updated_at.strftime('%Y-%m-%d %H:%M'),
            'due_date': task.due_date.strftime('%Y-%m-%d') if task.due_date else 'N/A',
            'duration_days': duration_days,
            'is_assigned': bool(task.professional),
            'assignment_status': 'Assigned' if task.professional else 'Unassigned',
            'progress_percentage': task.progress_percentage or 0,
            'estimated_completion': task.estimated_completion.strftime('%Y-%m-%d') if task.estimated_completion else 'N/A'
        })
    
    return JsonResponse({'tasks': tasks_data})

@login_required
def admin_verify_user(request, user_id):
    """API endpoint to verify a user (client or professional)"""
    if request.user.role != 'admin':
        return JsonResponse({'error': 'Unauthorized'}, status=403)
    
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)
    
    try:
        user = User.objects.get(id=user_id)
        user.is_verified = True
        user.save()
        
        # Log the verification activity
        UserActivity.objects.create(
            user=user,
            activity_type='verification',
            description=f'User {user.username} verified by admin {request.user.username}'
        )
        
        return JsonResponse({
            'success': True, 
            'message': f'User {user.username} verified successfully',
            'user_status': 'Verified'
        })
    except User.DoesNotExist:
        return JsonResponse({'error': 'User not found'}, status=404)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)

@login_required
def admin_blacklist_user(request, user_id):
    """API endpoint to blacklist/unblacklist a user"""
    if request.user.role != 'admin':
        return JsonResponse({'error': 'Unauthorized'}, status=403)
    
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)
    
    try:
        user = User.objects.get(id=user_id)
        action = request.POST.get('action', 'blacklist')
        
        if action == 'blacklist':
            user.is_blacklisted = True
            message = f'User {user.username} blacklisted successfully'
            activity_desc = f'User {user.username} blacklisted by admin {request.user.username}'
        else:
            user.is_blacklisted = False
            message = f'User {user.username} removed from blacklist successfully'
            activity_desc = f'User {user.username} removed from blacklist by admin {request.user.username}'
        
        user.save()
        
        # Log the blacklist activity
        UserActivity.objects.create(
            user=user,
            activity_type='blacklist' if action == 'blacklist' else 'unblacklist',
            description=activity_desc
        )
        
        return JsonResponse({
            'success': True, 
            'message': message,
            'user_status': 'Blacklisted' if user.is_blacklisted else ('Verified' if user.is_verified else 'Pending Verification')
        })
    except User.DoesNotExist:
        return JsonResponse({'error': 'User not found'}, status=404)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)
