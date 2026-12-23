from io import BytesIO
import json
from unittest.mock import patch
import urllib.error
from urllib.parse import parse_qs, urlparse

from django.contrib.auth.models import User
from django.core import mail
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from PIL import Image
from rest_framework.authtoken.models import Token
from rest_framework.test import APIClient

from .models import Follow, Post, StoredMedia, UserProfile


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


class RegistrationTests(TestCase):
    def setUp(self):
        self.client = APIClient()

    def test_register_creates_user_directly_without_otp(self):
        payload = {
            'username': 'new_member',
            'email': 'member@example.com',
            'password': 'StrongGymPass2026!',
        }

        res = self.client.post('/api/register/', payload, format='json')
        self.assertEqual(res.status_code, 201)
        self.assertIn('token', res.data)
        self.assertEqual(res.data['username'], 'new_member')
        self.assertEqual(len(mail.outbox), 0)
        self.assertTrue(User.objects.filter(username='new_member').exists())
        self.assertTrue(UserProfile.objects.filter(user__username='new_member').exists())

    def test_register_rejects_duplicate_username_or_email(self):
        User.objects.create_user(
            username='Existing_User',
            email='existing@example.com',
            password='StrongGymPass2026!',
        )

        dup_username_res = self.client.post(
            '/api/register/',
            {
                'username': 'existing_user',
                'email': 'other@example.com',
                'password': 'StrongGymPass2026!',
            },
            format='json',
        )
        self.assertEqual(dup_username_res.status_code, 400)

        dup_email_res = self.client.post(
            '/api/register/',
            {
                'username': 'brand_new',
                'email': 'EXISTING@EXAMPLE.COM',
                'password': 'StrongGymPass2026!',
            },
            format='json',
        )
        self.assertEqual(dup_email_res.status_code, 400)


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
    def test_resend_sandbox_rejection_returns_actionable_error_on_reset(self):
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
                '/api/password-reset/request/',
                {'email': 'pranjal.flex@example.com'},
                format='json',
            )
        self.assertEqual(res.status_code, 502)
        self.assertIn('own Resend account email', res.data['error'])


class ProfileSearchTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        for username in ['fit_pran_guy', 'pranjal_flexing', 'pran']:
            user = User.objects.create_user(
                username=username,
                email=f'{username}@example.com',
                password='StrongGymPass2026!',
            )
            UserProfile.objects.create(user=user)

    def test_partial_username_search_ranks_exact_and_prefix_first(self):
        res = self.client.get('/api/profiles/search/?q=pran')
        self.assertEqual(res.status_code, 200)
        usernames = [item['username'] for item in res.data]
        self.assertEqual(usernames, ['pran', 'pranjal_flexing', 'fit_pran_guy'])


class FeedOrderingTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.viewer = User.objects.create_user(
            username='viewer_user',
            email='viewer@example.com',
            password='StrongGymPass2026!',
        )
        self.followed_user = User.objects.create_user(
            username='followed_user',
            email='followed@example.com',
            password='StrongGymPass2026!',
        )
        self.other_user = User.objects.create_user(
            username='other_user',
            email='other@example.com',
            password='StrongGymPass2026!',
        )
        for u in (self.viewer, self.followed_user, self.other_user):
            UserProfile.objects.create(user=u)

        Follow.objects.create(follower=self.viewer, following=self.followed_user)

        self.older_followed_post = Post.objects.create(
            user=self.followed_user,
            image_url='https://example.com/followed-old.jpg',
            caption='Followed older',
        )
        self.newer_followed_post = Post.objects.create(
            user=self.followed_user,
            image_url='https://example.com/followed-new.jpg',
            caption='Followed newer',
        )
        self.newest_other_post = Post.objects.create(
            user=self.other_user,
            image_url='https://example.com/other-newest.jpg',
            caption='Other newest',
        )

    def test_followed_users_posts_appear_first_even_when_older(self):
        token = Token.objects.create(user=self.viewer)
        self.client.credentials(HTTP_AUTHORIZATION=f'Token {token.key}')

        res = self.client.get('/api/posts/')
        self.assertEqual(res.status_code, 200)
        ordered_ids = [post['id'] for post in res.data]
        self.assertEqual(
            ordered_ids,
            [
                self.newer_followed_post.id,
                self.older_followed_post.id,
                self.newest_other_post.id,
            ],
        )

    def test_unauthenticated_feed_orders_newest_first(self):
        res = self.client.get('/api/posts/')
        self.assertEqual(res.status_code, 200)
        ordered_ids = [post['id'] for post in res.data]
        self.assertEqual(
            ordered_ids,
            [
                self.newest_other_post.id,
                self.newer_followed_post.id,
                self.older_followed_post.id,
            ],
        )
