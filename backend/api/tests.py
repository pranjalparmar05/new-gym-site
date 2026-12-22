from io import BytesIO
import json
import re
from datetime import timedelta
from unittest.mock import patch
import urllib.error
from urllib.parse import parse_qs, urlparse

from django.contrib.auth.models import User
from django.core import mail
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from django.utils import timezone
from PIL import Image
from rest_framework.authtoken.models import Token
from rest_framework.test import APIClient

from .models import RegistrationOTP, StoredMedia, UserProfile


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


def _make_test_png_bytes():
    buf = BytesIO()
    Image.new('RGB', (1, 1), color=(163, 230, 53)).save(buf, format='PNG')
    return buf.getvalue()


class DatabaseMediaStorageTests(TestCase):
    PNG_BYTES = _make_test_png_bytes()

    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username='media_user',
            email='media@example.com',
            password='StrongGymPass2026!',
        )
        UserProfile.objects.create(user=self.user)
        self.token = Token.objects.create(user=self.user)
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {self.token.key}')

    def test_avatar_and_post_images_persist_in_database_and_serve(self):
        avatar_file = SimpleUploadedFile(
            'avatar_test.png', self.PNG_BYTES, content_type='image/png'
        )
        patch_res = self.client.patch(
            '/api/profiles/me/',
            {'avatar': avatar_file},
            format='multipart',
        )
        self.assertEqual(patch_res.status_code, 200)
        avatar_url = patch_res.data['avatar_url']
        avatar_path = urlparse(avatar_url).path

        media_res = self.client.get(avatar_path)
        self.assertEqual(media_res.status_code, 200)
        self.assertEqual(media_res.content, self.PNG_BYTES)
        self.assertTrue(StoredMedia.objects.filter(name__startswith='avatars/').exists())

        post_file = SimpleUploadedFile(
            'workout_test.png', self.PNG_BYTES, content_type='image/png'
        )
        post_res = self.client.post(
            '/api/posts/',
            {'image': post_file, 'caption': 'Leg day'},
            format='multipart',
        )
        self.assertEqual(post_res.status_code, 201)
        post_image_path = urlparse(post_res.data['image_url']).path

        post_media_res = self.client.get(post_image_path)
        self.assertEqual(post_media_res.status_code, 200)
        self.assertEqual(post_media_res.content, self.PNG_BYTES)
        self.assertTrue(StoredMedia.objects.filter(name__startswith='posts/').exists())

        feed_res = self.client.get('/api/posts/')
        self.assertEqual(feed_res.status_code, 200)
        self.assertEqual(feed_res.data[0]['avatar_url'], avatar_url)


class LoginIdentifierTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username='Pranjal_Flex',
            email='pranjal.flex@example.com',
            password='StrongGymPass2026!',
        )

    def test_login_accepts_case_insensitive_username_whitespace_and_email(self):
        for identifier in [
            'Pranjal_Flex',
            'pranjal_flex',
            '  PRANJAL_FLEX  ',
            'PRANJAL.FLEX@EXAMPLE.COM',
        ]:
            res = self.client.post(
                '/api/login/',
                {'username': identifier, 'password': 'StrongGymPass2026!'},
                format='json',
            )
            self.assertEqual(res.status_code, 200, f'Failed for {identifier}')
            self.assertEqual(res.data['username'], 'Pranjal_Flex')
            self.assertIn('token', res.data)

    def test_login_rejects_wrong_password(self):
        res = self.client.post(
            '/api/login/',
            {'username': 'pranjal_flex', 'password': 'WrongPassword123!'},
            format='json',
        )
        self.assertEqual(res.status_code, 401)

    @override_settings(
        RESEND_API_KEY='re_test_key',
        BREVO_API_KEY='',
        RESEND_FROM_EMAIL='onboarding@resend.dev',
    )
    def test_resend_sandbox_rejection_returns_actionable_error(self):
        error_body = BytesIO(
            json.dumps({
                'statusCode': 403,
                'message': (
                    'You can only send testing emails to your own email address '
                    '(owner@example.com).'
                ),
            }).encode('utf-8')
        )
        http_err = urllib.error.HTTPError(
            url='https://api.resend.com/emails',
            code=403,
            msg='Forbidden',
            hdrs={},
            fp=error_body,
        )
        with patch('api.views.urllib.request.urlopen', side_effect=http_err):
            res = self.client.post(
                '/api/register/send-otp/',
                {
                    'username': 'pranjal_flexing',
                    'email': 'pranjalyt243@gmail.com',
                    'password': 'StrongGymPass2026!',
                },
                format='json',
            )
        self.assertEqual(res.status_code, 502)
        self.assertIn('own Resend account email', res.data['error'])
        self.assertFalse(
            RegistrationOTP.objects.filter(email='pranjalyt243@gmail.com').exists()
        )
