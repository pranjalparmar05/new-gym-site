import re
from datetime import timedelta
from urllib.parse import parse_qs, urlparse

from django.contrib.auth.models import User
from django.core import mail
from django.test import TestCase, override_settings
from django.utils import timezone
from rest_framework.authtoken.models import Token
from rest_framework.test import APIClient

from .models import RegistrationOTP, UserProfile


@override_settings(
    MAILERS={'default': {'BACKEND': 'django.core.mail.backends.locmem.EmailBackend'}},
)
class PasswordResetTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username='rahul_fit',
            email='rahul@example.com',
            password='OldPassword123!',
        )
        self.old_token = Token.objects.create(user=self.user)

    def test_password_reset_full_flow(self):
        res = self.client.post(
            '/api/password-reset/request/',
            {'email': 'RAHUL@example.com'},
            format='json',
        )
        self.assertEqual(res.status_code, 200)
        self.assertEqual(len(mail.outbox), 1)

        body = mail.outbox[0].body
        link_line = next(line for line in body.splitlines() if 'reset_uid=' in line)
        query = parse_qs(urlparse(link_line.strip()).query)
        uid = query['reset_uid'][0]
        token = query['reset_token'][0]

        confirm_res = self.client.post(
            '/api/password-reset/confirm/',
            {'uid': uid, 'token': token, 'new_password': 'NewStrongPassword456!'},
            format='json',
        )
        self.assertEqual(confirm_res.status_code, 200)

        self.assertFalse(Token.objects.filter(key=self.old_token.key).exists())
        login_res = self.client.post(
            '/api/login/',
            {'username': 'rahul_fit', 'password': 'NewStrongPassword456!'},
            format='json',
        )
        self.assertEqual(login_res.status_code, 200)

        reuse_res = self.client.post(
            '/api/password-reset/confirm/',
            {'uid': uid, 'token': token, 'new_password': 'AnotherPassword789!'},
            format='json',
        )
        self.assertEqual(reuse_res.status_code, 400)

    def test_unknown_email_returns_generic_200(self):
        res = self.client.post(
            '/api/password-reset/request/',
            {'email': 'nobody@example.com'},
            format='json',
        )
        self.assertEqual(res.status_code, 200)
        self.assertEqual(len(mail.outbox), 0)

    def test_weak_password_rejected(self):
        res = self.client.post(
            '/api/password-reset/request/',
            {'email': 'rahul@example.com'},
            format='json',
        )
        self.assertEqual(res.status_code, 200)
        body = mail.outbox[0].body
        link_line = next(line for line in body.splitlines() if 'reset_uid=' in line)
        query = parse_qs(urlparse(link_line.strip()).query)

        weak_res = self.client.post(
            '/api/password-reset/confirm/',
            {
                'uid': query['reset_uid'][0],
                'token': query['reset_token'][0],
                'new_password': '123',
            },
            format='json',
        )
        self.assertEqual(weak_res.status_code, 400)


@override_settings(
    MAILERS={'default': {'BACKEND': 'django.core.mail.backends.locmem.EmailBackend'}},
)
class RegistrationOTPTests(TestCase):
    def setUp(self):
        self.client = APIClient()

    def test_register_requires_and_verifies_otp(self):
        payload = {
            'username': 'new_member',
            'email': 'member@example.com',
            'password': 'StrongGymPass2026!',
        }

        send_res = self.client.post('/api/register/send-otp/', payload, format='json')
        self.assertEqual(send_res.status_code, 200)
        self.assertEqual(len(mail.outbox), 1)
        self.assertFalse(User.objects.filter(username='new_member').exists())

        otp_match = re.search(r'(\d{6})', mail.outbox[0].body)
        self.assertIsNotNone(otp_match)
        otp = otp_match.group(1)

        wrong_otp = '000000' if otp != '000000' else '111111'
        bad_res = self.client.post(
            '/api/register/verify-otp/',
            {**payload, 'otp': wrong_otp},
            format='json',
        )
        self.assertEqual(bad_res.status_code, 400)
        self.assertFalse(User.objects.filter(username='new_member').exists())

        ok_res = self.client.post(
            '/api/register/verify-otp/',
            {**payload, 'otp': otp},
            format='json',
        )
        self.assertEqual(ok_res.status_code, 201)
        self.assertIn('token', ok_res.data)
        self.assertTrue(User.objects.filter(username='new_member').exists())
        self.assertTrue(UserProfile.objects.filter(user__username='new_member').exists())
        self.assertFalse(RegistrationOTP.objects.filter(email='member@example.com').exists())

    def test_expired_otp_rejected(self):
        payload = {
            'username': 'expired_user',
            'email': 'expired@example.com',
            'password': 'StrongGymPass2026!',
        }
        self.client.post('/api/register/send-otp/', payload, format='json')
        otp = re.search(r'(\d{6})', mail.outbox[0].body).group(1)
        RegistrationOTP.objects.filter(email='expired@example.com').update(
            expires_at=timezone.now() - timedelta(minutes=1)
        )

        res = self.client.post(
            '/api/register/verify-otp/',
            {**payload, 'otp': otp},
            format='json',
        )
        self.assertEqual(res.status_code, 400)
        self.assertFalse(User.objects.filter(username='expired_user').exists())
