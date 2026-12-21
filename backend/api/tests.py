from urllib.parse import parse_qs, urlparse

from django.contrib.auth.models import User
from django.core import mail
from django.test import TestCase, override_settings
from rest_framework.authtoken.models import Token
from rest_framework.test import APIClient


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

        # Old auth token is invalidated and new password works
        self.assertFalse(Token.objects.filter(key=self.old_token.key).exists())
        login_res = self.client.post(
            '/api/login/',
            {'username': 'rahul_fit', 'password': 'NewStrongPassword456!'},
            format='json',
        )
        self.assertEqual(login_res.status_code, 200)

        # Reset token cannot be reused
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
