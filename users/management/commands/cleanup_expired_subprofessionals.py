from django.core.management.base import BaseCommand
from django.utils import timezone
from users.models import User
import logging

logger = logging.getLogger(__name__)

class Command(BaseCommand):
    help = 'Delete subprofessionals with expired temporary passwords (24+ hours old)'

    def add_arguments(self, parser):
        parser.add_argument(
            '--dry-run',
            action='store_true',
            help='Show what would be deleted without actually deleting',
        )

    def handle(self, *args, **options):
        dry_run = options['dry_run']
        
        # Find all subprofessionals with expired temporary passwords
        expired_subprofessionals = User.objects.filter(
            role='subprofessional',
            has_temporary_password=True,
            temp_password_expires_at__lt=timezone.now()
        )
        
        count = expired_subprofessionals.count()
        
        if count == 0:
            self.stdout.write(
                self.style.SUCCESS('No expired subprofessionals found.')
            )
            return
        
        if dry_run:
            self.stdout.write(
                self.style.WARNING(f'DRY RUN: Would delete {count} expired subprofessionals:')
            )
            for user in expired_subprofessionals:
                hours_expired = (timezone.now() - user.temp_password_expires_at).total_seconds() / 3600
                self.stdout.write(
                    f'  - {user.username} (expired {hours_expired:.1f} hours ago, main: {user.main_professional})'
                )
        else:
            # Log the deletions
            for user in expired_subprofessionals:
                hours_expired = (timezone.now() - user.temp_password_expires_at).total_seconds() / 3600
                logger.info(
                    f'Deleting expired subprofessional: {user.username} '
                    f'(expired {hours_expired:.1f} hours ago, main: {user.main_professional})'
                )
            
            # Delete the expired users
            deleted_count, _ = expired_subprofessionals.delete()
            
            self.stdout.write(
                self.style.SUCCESS(f'Successfully deleted {deleted_count} expired subprofessionals.')
            )
            
            logger.info(f'Cleanup completed: {deleted_count} expired subprofessionals deleted')
