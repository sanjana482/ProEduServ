import os
from django.core.management.base import BaseCommand
from django.contrib.auth.models import User


class Command(BaseCommand):
    help = 'Creates or updates the default super admin user'

    def add_arguments(self, parser):
        parser.add_argument('--username', type=str, default=os.getenv('ADMIN_USERNAME', 'admin'))
        parser.add_argument('--email', type=str, default=os.getenv('ADMIN_EMAIL', 'admin@admissionquest.com'))
        parser.add_argument('--password', type=str, default=os.getenv('ADMIN_PASSWORD', 'AdminPassword@123'))

    def handle(self, *args, **options):
        username = options['username']
        email = options['email']
        password = options['password']

        user, created = User.objects.get_or_create(username=username, defaults={'email': email})
        user.email = email
        user.set_password(password)
        user.is_superuser = True
        user.is_staff = True
        user.save()

        if created:
            self.stdout.write(self.style.SUCCESS(f"Super admin '{username}' successfully created."))
        else:
            self.stdout.write(self.style.SUCCESS(f"Super admin '{username}' credentials updated."))
        self.stdout.write(self.style.NOTICE(f"Email: {email} | Password: {password}"))
