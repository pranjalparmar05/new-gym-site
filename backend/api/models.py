from django.db import models
import uuid
from django.contrib.auth.models import User

import uuid
from django.db import models
from django.contrib.auth.models import User


class UserSubscription(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    plan_name = models.CharField(max_length=100)
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    payment_method = models.CharField(max_length=50, default="Fake UPI / Card")
    receipt_number = models.CharField(max_length=50, unique=True, blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def save(self, *args, **kwargs):
        if not self.receipt_number:
            self.receipt_number = f"PULSE-REC-{uuid.uuid4().hex[:8].upper()}"
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.user.username} - {self.plan_name} [{self.receipt_number}]"

class GymClass(models.Model):
    title = models.CharField(max_length=100)
    category = models.CharField(max_length=50) # e.g. Strength, HIIT, Boxing
    time = models.CharField(max_length=50)
    duration = models.CharField(max_length=30)
    level = models.CharField(max_length=30)
    trainer_name = models.CharField(max_length=100)
    description = models.TextField()

    def __str__(self):
        return self.title
    
class Booking(models.Model):
    name = models.CharField(max_length=100)
    email = models.EmailField()
    phone = models.CharField(max_length=20)
    selected_item = models.CharField(max_length=200)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.name} - {self.selected_item}"

class MembershipPlan(models.Model):
    name = models.CharField(max_length=50)
    tagline = models.CharField(max_length=200)
    monthly_price = models.DecimalField(max_digits=10, decimal_places=2)
    annual_price = models.DecimalField(max_digits=10, decimal_places=2)
    is_popular = models.BooleanField(default=False)
    features = models.JSONField(default=list)

    def __str__(self):
        return self.name

class Trainer(models.Model):
    name = models.CharField(max_length=100)
    role = models.CharField(max_length=100)
    experience = models.CharField(max_length=50)
    specialties = models.JSONField(default=list)
    bio = models.TextField()
    image_url = models.URLField()

    def __str__(self):
        return self.name

class TrainerBooking(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, null=True, blank=True)
    trainer = models.ForeignKey(Trainer, on_delete=models.CASCADE)
    session_date = models.DateField()
    session_time = models.TimeField()
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user.username if self.user else 'Guest'} - {self.trainer.name} on {self.session_date} at {self.session_time}"


from django.contrib.auth.models import User
from django.db import models

from django.contrib.auth.models import User
from django.db import models
from django.utils import timezone


class UserProfile(models.Model):
  user = models.OneToOneField(
      User, on_delete=models.CASCADE, related_name='profile'
  )
  bio = models.TextField(blank=True, null=True)
  avatar = models.ImageField(upload_to='avatars/', blank=True, null=True)
  avatar_url = models.URLField(blank=True, null=True)
  created_at = models.DateTimeField(default=timezone.now)

  def __str__(self):
    return f"{self.user.username}'s Profile"

    @property
    def post_count(self):
        # Assuming you have or will create a Post model linked to user
        return self.user.posts.count() if hasattr(self.user, 'posts') else 0

    @property
    def followers_count(self):
        return self.followers.count()

    @property
    def following_count(self):
        return self.user.following.count()

from django.db import models
from django.contrib.auth.models import User

from django.db import models
from django.contrib.auth.models import User

class Post(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='posts')
    image = models.ImageField(upload_to='posts/', blank=True, null=True)
    image_url = models.URLField(blank=True, null=True)
    caption = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user.username} - {self.id}"

    @property
    def get_image_url(self):
        if self.image:
            return self.image.url
        return self.image_url or ''

    @property
    def likes_count(self):
        return self.likes.count()

    @property
    def comments_count(self):
        return self.comments.count()


class Comment(models.Model):
    post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name='comments')
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    text = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user.username} on Post {self.post.id}"


class Like(models.Model):
    post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name='likes')
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('post', 'user') # Ensures a user can only like a post once

    def __str__(self):
        return f"{self.user.username} liked Post {self.post.id}"

from django.contrib.auth.models import User
from django.db import models

class Follow(models.Model):
    follower = models.ForeignKey(User, related_name='following_relations', on_delete=models.CASCADE)
    following = models.ForeignKey(User, related_name='follower_relations', on_delete=models.CASCADE)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('follower', 'following')

    def __str__(self):
        return f"{self.follower.username} follows {self.following.username}"


class RegistrationOTP(models.Model):
    email = models.EmailField(db_index=True)
    username = models.CharField(max_length=150)
    otp_hash = models.CharField(max_length=128)
    attempts = models.PositiveSmallIntegerField(default=0)
    expires_at = models.DateTimeField()
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"OTP for {self.email} ({self.username})"


class StoredMedia(models.Model):
    name = models.CharField(max_length=255, unique=True)
    content_type = models.CharField(max_length=120, default='application/octet-stream')
    data = models.BinaryField()
    size = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name