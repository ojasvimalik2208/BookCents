from django.contrib import admin
from .models import Task, Document, Comment

@admin.register(Task)
class TaskAdmin(admin.ModelAdmin):
    list_display = ('task_id', 'client', 'professional', 'task_type', 'status', 'created_at')
    list_filter = ('task_type', 'status', 'created_at')
    search_fields = ('task_id', 'client__username', 'professional__username', 'description')
    ordering = ('-created_at',)
    readonly_fields = ('task_id', 'created_at', 'updated_at')
    
    fieldsets = (
        ('Task Information', {
            'fields': ('task_id', 'task_type', 'description', 'status')
        }),
        ('Assignment', {
            'fields': ('client', 'professional')
        }),
        ('Dates', {
            'fields': ('created_at', 'updated_at', 'due_date')
        }),
    )
    
    actions = ['assign_to_professional', 'mark_completed']
    
    def assign_to_professional(self, request, queryset):
        # This would need professional selection logic
        pass
    assign_to_professional.short_description = "Assign selected tasks to professional"
    
    def mark_completed(self, request, queryset):
        updated = queryset.update(status='completed')
        self.message_user(request, f'{updated} tasks were marked as completed.')
    mark_completed.short_description = "Mark selected tasks as completed"

@admin.register(Document)
class DocumentAdmin(admin.ModelAdmin):
    list_display = ('filename', 'task', 'uploaded_by', 'uploaded_at')
    list_filter = ('uploaded_at', 'uploaded_by__role')
    search_fields = ('filename', 'task__task_id', 'description')
    ordering = ('-uploaded_at',)
    readonly_fields = ('uploaded_at',)

@admin.register(Comment)
class CommentAdmin(admin.ModelAdmin):
    list_display = ('task', 'user', 'timestamp', 'content_preview')
    list_filter = ('timestamp', 'user__role')
    search_fields = ('task__task_id', 'user__username', 'content')
    ordering = ('-timestamp',)
    readonly_fields = ('timestamp',)
    
    def content_preview(self, obj):
        return obj.content[:50] + '...' if len(obj.content) > 50 else obj.content
    content_preview.short_description = 'Content Preview'
