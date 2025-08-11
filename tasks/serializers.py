from rest_framework import serializers
from .models import Task, Document, Comment
from users.models import User

class TaskSerializer(serializers.ModelSerializer):
    client_name = serializers.CharField(source='client.username', read_only=True)
    professional_code = serializers.CharField(source='professional.code', read_only=True)
    progress_percentage = serializers.SerializerMethodField()
    
    class Meta:
        model = Task
        fields = ['id', 'task_id', 'client', 'client_name', 'professional', 'professional_code', 
                 'task_type', 'status', 'description', 'created_at', 'updated_at', 'due_date', 'progress_percentage']
        read_only_fields = ['task_id', 'created_at', 'updated_at']
    
    def get_progress_percentage(self, obj):
        return obj.get_progress_percentage()

class ClientTaskSerializer(serializers.ModelSerializer):
    """Task serializer for client view - hides professional details"""
    progress_percentage = serializers.SerializerMethodField()
    
    class Meta:
        model = Task
        fields = ['id', 'task_id', 'task_type', 'status', 'description', 'created_at', 'due_date', 'progress_percentage']
        read_only_fields = ['task_id', 'created_at']
    
    def get_progress_percentage(self, obj):
        return obj.get_progress_percentage()

class ProfessionalTaskSerializer(serializers.ModelSerializer):
    """Task serializer for professional view - includes client info"""
    client_name = serializers.CharField(source='client.username', read_only=True)
    client_phone = serializers.CharField(source='client.phone', read_only=True)
    
    class Meta:
        model = Task
        fields = ['id', 'task_id', 'client_name', 'client_phone', 'task_type', 'status', 
                 'description', 'created_at', 'updated_at', 'due_date']
        read_only_fields = ['task_id', 'created_at', 'updated_at', 'client_name', 'client_phone']

class DocumentSerializer(serializers.ModelSerializer):
    uploaded_by_name = serializers.SerializerMethodField()
    
    class Meta:
        model = Document
        fields = ['id', 'task', 'file', 'filename', 'description', 'uploaded_at', 'uploaded_by_name']
        read_only_fields = ['uploaded_at']
    
    def get_uploaded_by_name(self, obj):
        if obj.uploaded_by:
            if obj.uploaded_by.role == 'professional':
                return "Your Assigned Professional"
            elif obj.uploaded_by.role == 'admin':
                return "Support Team"
            else:
                return "You"
        return "System"

class CommentSerializer(serializers.ModelSerializer):
    user_display_name = serializers.SerializerMethodField()
    
    class Meta:
        model = Comment
        fields = ['id', 'task', 'content', 'timestamp', 'user_display_name']
        read_only_fields = ['timestamp']
    
    def get_user_display_name(self, obj):
        return obj.get_user_display_name()

class TaskCreationSerializer(serializers.ModelSerializer):
    """Serializer for creating new tasks"""
    class Meta:
        model = Task
        fields = ['task_type', 'description']
    
    def create(self, validated_data):
        # Client will be set from the request user
        validated_data['client'] = self.context['request'].user
        # Professional assignment will be handled by auto-assignment logic
        return super().create(validated_data)
