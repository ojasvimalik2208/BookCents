from rest_framework import serializers
from .models import User

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'phone', 'role', 'pan_number', 'aadhar_number', 'is_verified', 'code', 'created_at']
        read_only_fields = ['id', 'code', 'created_at']

class ClientRegistrationSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True)
    confirm_password = serializers.CharField(write_only=True)
    
    class Meta:
        model = User
        fields = ['first_name', 'middle_name', 'last_name', 'username', 'email', 'phone', 
                 'pan_number', 'aadhar_number', 'password', 'confirm_password']
    
    def validate_username(self, value):
        """Validate username uniqueness"""
        if User.objects.filter(username=value).exists():
            raise serializers.ValidationError("This username is already taken. Please choose a different one.")
        return value
    
    def validate_email(self, value):
        """Validate email uniqueness and format"""
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError("This email address is already registered. Please use a different email.")
        return value
    
    def validate_phone(self, value):
        """Validate phone number format and uniqueness"""
        import re
        # Check if phone number matches international format with country code
        phone_pattern = r'^\+\d{1,3}\d{10,14}$'
        if not re.match(phone_pattern, value):
            raise serializers.ValidationError("Please enter phone number with country code (e.g., +91xxxxxxxxxx)")
        
        if User.objects.filter(phone=value).exists():
            raise serializers.ValidationError("This phone number is already registered.")
        return value
    
    def validate_first_name(self, value):
        """Validate first name is not empty"""
        if not value or not value.strip():
            raise serializers.ValidationError("First name is required.")
        return value.strip().title()
    
    def validate_last_name(self, value):
        """Validate last name is not empty"""
        if not value or not value.strip():
            raise serializers.ValidationError("Last name is required.")
        return value.strip().title()
    
    def validate_middle_name(self, value):
        """Validate and format middle name if provided"""
        if value:
            return value.strip().title()
        return value
    
    def validate_pan_number(self, value):
        """Validate PAN number format and uniqueness"""
        import re
        pan_pattern = r'^[A-Z]{5}[0-9]{4}[A-Z]{1}$'
        if not re.match(pan_pattern, value.upper()):
            raise serializers.ValidationError("Please enter a valid PAN number (Format: ABCDE1234F)")
        
        if User.objects.filter(pan_number=value.upper()).exists():
            raise serializers.ValidationError("This PAN number is already registered.")
        return value.upper()
    
    def validate_aadhar_number(self, value):
        """Validate Aadhar number format and uniqueness"""
        import re
        aadhar_pattern = r'^[0-9]{12}$'
        if not re.match(aadhar_pattern, value):
            raise serializers.ValidationError("Please enter a valid 12-digit Aadhar number")
        
        if User.objects.filter(aadhar_number=value).exists():
            raise serializers.ValidationError("This Aadhar number is already registered.")
        return value
    
    def validate(self, data):
        if data['password'] != data['confirm_password']:
            raise serializers.ValidationError({"confirm_password": "Passwords don't match"})
        
        return data
    
    def create(self, validated_data):
        validated_data.pop('confirm_password')
        password = validated_data.pop('password')
        user = User.objects.create_user(
            role='client',
            is_verified=False,
            **validated_data
        )
        user.set_password(password)
        user.save()
        return user

class ProfessionalRegistrationSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True)
    confirm_password = serializers.CharField(write_only=True)
    
    class Meta:
        model = User
        fields = ['first_name', 'middle_name', 'last_name', 'username', 'email', 'phone', 
                 'specialization', 'experience_years', 'qualification', 'license_number', 
                 'password', 'confirm_password']
    
    def validate_username(self, value):
        """Validate username uniqueness"""
        if User.objects.filter(username=value).exists():
            raise serializers.ValidationError("This username is already taken. Please choose a different one.")
        return value
    
    def validate_email(self, value):
        """Validate email uniqueness and format"""
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError("This email address is already registered. Please use a different email.")
        return value
    
    def validate_phone(self, value):
        """Validate phone number format and uniqueness"""
        import re
        # Check if phone number matches international format with country code
        phone_pattern = r'^\+\d{1,3}\d{10,14}$'
        if not re.match(phone_pattern, value):
            raise serializers.ValidationError("Please enter phone number with country code (e.g., +91xxxxxxxxxx)")
        
        if User.objects.filter(phone=value).exists():
            raise serializers.ValidationError("This phone number is already registered.")
        return value
    
    def validate_first_name(self, value):
        """Validate first name is not empty"""
        if not value or not value.strip():
            raise serializers.ValidationError("First name is required.")
        return value.strip().title()
    
    def validate_last_name(self, value):
        """Validate last name is not empty"""
        if not value or not value.strip():
            raise serializers.ValidationError("Last name is required.")
        return value.strip().title()
    
    def validate_middle_name(self, value):
        """Validate and format middle name if provided"""
        if value:
            return value.strip().title()
        return value
    
    def validate(self, data):
        if data['password'] != data['confirm_password']:
            raise serializers.ValidationError({"confirm_password": "Passwords don't match"})
        
        # Check if license number is unique (if provided)
        if data.get('license_number') and User.objects.filter(license_number=data['license_number']).exists():
            raise serializers.ValidationError({"license_number": "This license number is already registered"})
        
        return data
    
    def create(self, validated_data):
        validated_data.pop('confirm_password')
        password = validated_data.pop('password')
        
        user = User.objects.create_user(
            role='professional',
            is_verified=False,  # Requires admin verification
            professional_availability=True,
            max_concurrent_tasks=5,  # Default limit
            **validated_data
        )
        user.set_password(password)
        user.save()
        return user

class ProfessionalSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username', 'code', 'email', 'phone', 'specialization', 
                 'experience_years', 'qualification', 'is_verified', 'created_at']
        read_only_fields = ['id', 'code', 'created_at']

class AdminUserSerializer(serializers.ModelSerializer):
    """Full user serializer for admin use"""
    class Meta:
        model = User
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'updated_at']
