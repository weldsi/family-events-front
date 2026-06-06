import { Link } from 'react-router-dom';
import { UK } from '@/locale/uk';
import type { MeProfile } from '@/types/me';

type Props = {
  profile: MeProfile;
};

export function ProfileCard({ profile }: Props) {
  const initials = `${profile.firstName[0] ?? ''}${profile.lastName[0] ?? ''}`.toUpperCase();

  return (
    <div className="profile-card">
      <div className="profile-card__avatar">
        {profile.avatarUrl ? (
          <img src={profile.avatarUrl} alt="" width={72} height={72} />
        ) : (
          <span className="profile-card__initials" aria-hidden="true">
            {initials}
          </span>
        )}
      </div>
      <div className="profile-card__body">
        <h2 className="profile-card__name">
          {profile.firstName} {profile.lastName}
        </h2>
        <p className="profile-card__email">{profile.email}</p>
        <Link to="/settings" className="profile-card__link">
          {UK.dashboard.settings}
        </Link>
      </div>
    </div>
  );
}
