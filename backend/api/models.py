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