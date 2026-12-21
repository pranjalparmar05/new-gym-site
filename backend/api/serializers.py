from rest_framework import serializers
from .models import GymClass, MembershipPlan, Trainer, Booking
from django.contrib.auth.models import User
from .models import UserSubscription
from rest_framework import serializers
from .models import Post, Comment, Like
from rest_framework import serializers
from .models import UserSubscription
from .models import Follow

class UserSubscriptionSerializer(serializers.ModelSerializer):
    username = serializers.ReadOnlyField(source='user.username')

    class Meta:
        model = UserSubscription
        fields = '__all__'
        read_only_fields = ('user', 'receipt_number', 'created_at')

class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = ('username', 'email', 'password', 'first_name', 'last_name')

    def create(self, validated_data):
        user = User.objects.create_user(
            username=validated_data['username'],
            email=validated_data.get('email', ''),
            password=validated_data['password'],
            first_name=validated_data.get('first_name', ''),
            last_name=validated_data.get('last_name', '')
        )
        return user

class GymClassSerializer(serializers.ModelSerializer):
    class Meta:
        model = GymClass
        fields = '__all__'

class MembershipPlanSerializer(serializers.ModelSerializer):
    class Meta:
        model = MembershipPlan
        fields = '__all__'

class TrainerSerializer(serializers.ModelSerializer):
    class Meta:
        model = Trainer
        fields = '__all__'

class BookingSerializer(serializers.ModelSerializer):
    class Meta:
        model = Booking
        fields = '__all__'
        from rest_framework import serializers

from rest_framework import serializers
from .models import TrainerBooking

class TrainerBookingSerializer(serializers.ModelSerializer):
    username = serializers.ReadOnlyField(source='user.username')
    trainer_name = serializers.ReadOnlyField(source='trainer.name')

    class Meta:
        model = TrainerBooking
        fields = '__all__'
        read_only_fields = ('user', 'created_at')
        
from rest_framework import serializers
from django.contrib.auth.models import User
from .models import UserProfile

class UserProfileSerializer(serializers.ModelSerializer):
    username = serializers.ReadOnlyField(source='user.username')
    followers_count = serializers.SerializerMethodField()
    following_count = serializers.SerializerMethodField()
    is_following = serializers.SerializerMethodField()
    avatar_url = serializers.SerializerMethodField()

    class Meta:
        model = UserProfile
        fields = ['id', 'username', 'bio', 'avatar', 'avatar_url', 'followers_count', 'following_count', 'is_following']
        read_only_fields = ['user']

    def get_followers_count(self, obj):
        return Follow.objects.filter(following=obj.user).count()

    def get_following_count(self, obj):
        return Follow.objects.filter(follower=obj.user).count()

    def get_is_following(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return Follow.objects.filter(follower=request.user, following=obj.user).exists()
        return False

    def get_avatar_url(self, obj):
        request = self.context.get('request')
        if obj.avatar:
            if request:
                return request.build_absolute_uri(obj.avatar.url)
            return f"http://127.0.0.1:8000{obj.avatar.url}"
        return obj.avatar_url or ''

from rest_framework import serializers
from .models import Post, Comment, Like

class CommentSerializer(serializers.ModelSerializer):
    username = serializers.ReadOnlyField(source='user.username')

    class Meta:
        model = Comment
        fields = ['id', 'username', 'text', 'created_at']
        read_only_fields = ['user', 'created_at']


class PostSerializer(serializers.ModelSerializer):
    username = serializers.ReadOnlyField(source='user.username')
    avatar_url = serializers.SerializerMethodField()
    likes_count = serializers.ReadOnlyField()
    comments_count = serializers.ReadOnlyField()
    comments = CommentSerializer(many=True, read_only=True)
    is_liked = serializers.SerializerMethodField()

    class Meta:
        model = Post
        fields = ['id', 'username', 'avatar_url', 'image', 'image_url', 'caption', 'created_at', 'likes_count', 'comments_count', 'comments', 'is_liked']
        read_only_fields = ['user', 'created_at']

    def get_avatar_url(self, obj):
        profile = getattr(obj.user, 'profile', None)
        if not profile:
            return None
        request = self.context.get('request')
        if profile.avatar:
            if request:
                return request.build_absolute_uri(profile.avatar.url)
            return f"http://127.0.0.1:8000{profile.avatar.url}"
        return profile.avatar_url or None

    def get_is_liked(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return obj.likes.filter(user=request.user).exists()
        return False

    def to_representation(self, instance):
        representation = super().to_representation(instance)
        request = self.context.get('request')
        
        if instance.image:
            if request:
                representation['image_url'] = request.build_absolute_uri(instance.image.url)
            else:
                representation['image_url'] = f"http://127.0.0.1:8000{instance.image.url}"
        else:
            representation['image_url'] = instance.image_url or ''
            
        return representation

class UserProfileSerializer(serializers.ModelSerializer):
    username = serializers.ReadOnlyField(source='user.username')
    followers_count = serializers.SerializerMethodField()
    following_count = serializers.SerializerMethodField()
    is_following = serializers.SerializerMethodField()
    avatar_url = serializers.SerializerMethodField()

    class Meta:
        model = UserProfile
        fields = ['id', 'username', 'bio', 'avatar', 'avatar_url', 'followers_count', 'following_count', 'is_following']
        read_only_fields = ['user']

    def get_followers_count(self, obj):
        return Follow.objects.filter(following=obj.user).count()

    def get_following_count(self, obj):
        return Follow.objects.filter(follower=obj.user).count()

    def get_is_following(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return Follow.objects.filter(follower=request.user, following=obj.user).exists()
        return False

    def get_avatar_url(self, obj):
        request = self.context.get('request')
        if obj.avatar:
            if request:
                return request.build_absolute_uri(obj.avatar.url)
            return f"http://127.0.0.1:8000{obj.avatar.url}"
        return obj.avatar_url or None