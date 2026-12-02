import { ArrowUpRight, Star } from "lucide-react";

export function StudentCard({
  name,
  role,
  initials,
  color,
  avatarUrl,
}: {
  name: string;
  role: string;
  initials: string;
  color: string;
  avatarUrl?: string | null;
}) {
  return (
    <article className={`student-card student-${color}`}>
      <div className="student-photo-placeholder">
        {avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={avatarUrl}
            alt={name}
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <>
            <span>{initials}</span>
            <small>
              PHOTO
              <br />
              GOES HERE
            </small>
          </>
        )}
        <Star className="student-star" size={17} />
      </div>
      <div className="student-info">
        <div>
          <h3>{name}</h3>
          <p>{role}</p>
        </div>
        <span className="student-arrow">
          <ArrowUpRight size={17} />
        </span>
      </div>
    </article>
  );
}
