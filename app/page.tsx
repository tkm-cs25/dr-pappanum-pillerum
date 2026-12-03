import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { Hero } from "@/components/hero";
import { TkmScrollEntrance } from "@/components/tkm-scroll-entrance";
import { SectionHeading } from "@/components/section-heading";
import { StudentCard } from "@/components/student-card";
import { MemoryGallery } from "@/components/memory-gallery";
import { Footer } from "@/components/footer";
import { ArrowUpRight, CalendarDays, Camera, Code2, Heart, MessageCircle, Sparkles, Trophy } from "lucide-react";
import { getSession } from "@/lib/auth/session";
import { listApprovedProfiles } from "@/lib/services/people";
import { listApprovedMilestones, listApprovedPhotos } from "@/lib/services/memories";
import { listApprovedProjects } from "@/lib/services/awards-projects";

function toInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export default async function Home() {
  const hasDb = Boolean(process.env.DATABASE_URL);
  const [session, profiles, photos, milestones, projectsList] = await Promise.all([
    getSession(),
    hasDb ? listApprovedProfiles() : Promise.resolve([]),
    hasDb ? listApprovedPhotos(3) : Promise.resolve([]),
    hasDb ? listApprovedMilestones() : Promise.resolve([]),
    hasDb ? listApprovedProjects(3) : Promise.resolve([]),
  ]);

  const featuredStudents = profiles.slice(0, 4);
  const featuredMilestones = milestones.slice(0, 2);

  return (
    <main>
      <TkmScrollEntrance />
      <SiteHeader user={session ? { name: session.user.name, role: session.user.role } : null} />
      <Hero />

      <section className="section-wrap people-section" id="people">
        <SectionHeading
          eyebrow="THE PEOPLE BEHIND THE MADNESS"
          title={"A hundred different stories.\nOne shared chapter."}
          note="The faces, voices and personalities that made this batch what it is."
          action="Meet everyone"
          href="/people"
        />
        {featuredStudents.length > 0 ? (
          <div className="student-grid">
            {featuredStudents.map((student) => (
              <Link key={student.id} href={`/people/${student.slug}`} className="student-card-link">
                <StudentCard
                  name={student.displayName}
                  role={student.roleTagline}
                  initials={toInitials(student.displayName)}
                  color={student.accentColor}
                  avatarUrl={student.avatarUrl}
                />
              </Link>
            ))}
          </div>
        ) : (
          <p className="demo-note">
            <span className="demo-dot" /> Approved 2025 CSE batchmate profiles will appear here as batchmates join the
            scrapbook.
          </p>
        )}
      </section>

      <section className="memory-section" id="memories">
        <div className="section-wrap">
          <SectionHeading
            eyebrow="MEMORY LANE"
            title={"Some moments deserve\na permanent home."}
            note="A camera roll with a heartbeat. Add the blurry ones too — they usually hold the best stories."
            action="Open the albums"
            href="/memories"
          />
          {photos.length > 0 ? (
            <MemoryGallery memories={photos} />
          ) : (
            <p className="demo-note">
              <span className="demo-dot" /> The albums are open — upload the first batch photographs in Memory Lane.
            </p>
          )}
        </div>
      </section>

      <section className="section-wrap journey-section" id="journey">
        <div className="journey-copy">
          <span className="eyebrow">OUR JOURNEY</span>
          <h2>
            From “hello” to
            <br />
            remember when…
          </h2>
          <p>
            We’re still writing this part. The first introductions, the unexpected wins, the trips, the deadlines, the
            stories that somehow became legends.
          </p>
          <Link className="text-link" href="/journey">
            Walk through our journey <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
        </div>
        <div className="timeline-preview">
          <div className="timeline-line" />
          {featuredMilestones.length > 0 ? (
            featuredMilestones.map((item) => (
              <article key={item.id} className="timeline-item">
                <span className="timeline-pin" />
                <span className="timeline-date">{item.displayDateLabel}</span>
                <h3>{item.title}</h3>
                <p>{item.summary}</p>
              </article>
            ))
          ) : (
            <article className="timeline-item">
              <span className="timeline-pin" />
              <span className="timeline-date">THE CHAPTERS AHEAD</span>
              <h3>More stories loading…</h3>
              <p>This timeline belongs to everyone in the batch. Add a milestone when it happens.</p>
            </article>
          )}
        </div>
      </section>

      <section className="awards-section" id="hall-of-fame">
        <div className="section-wrap awards-inner">
          <div className="award-stamp">
            <Trophy size={28} strokeWidth={1.5} aria-hidden="true" />
            <span>
              BATCH
              <br />
              AWARDS
            </span>
          </div>
          <div className="awards-copy">
            <span className="eyebrow">HALL OF FAME</span>
            <h2>
              Legends are not born.
              <br />
              They are chosen by the batch.
            </h2>
            <p>
              The 2 AM debugger. The professional sleeper. The human Google. A little recognition for the characters who
              make the plot interesting.
            </p>
            <Link className="button button-dark" href="/hall-of-fame">
              See the nominations <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>
          <div className="award-list">
            <div>
              <span className="award-list-dot" aria-hidden="true" />
              <strong>The 2 AM Debugger</strong>
              <small>For fixing what broke at 1:59 AM</small>
            </div>
            <div>
              <span className="award-list-dot" aria-hidden="true" />
              <strong>The Human Google</strong>
              <small>Knows a guy who knows the answer</small>
            </div>
            <div>
              <span className="award-list-dot" aria-hidden="true" />
              <strong>Last-Minute Legend</strong>
              <small>Deadline? What deadline?</small>
            </div>
          </div>
        </div>
      </section>

      <section className="community-section section-wrap" id="community">
        <SectionHeading
          title={"Leave a little piece\nof yourself here."}
          note="A thank-you, a confession, a message for someone who made the semester better. Keep it kind. Keep it real."
        />
        <div className="note-grid">
          <Link className="paper-note note-yellow" href="/confessions">
            <span className="pin" />
            <span className="note-label">
              <MessageCircle size={14} aria-hidden="true" /> CONFESSION WALL
            </span>
            <p>“To the person who shared their notes before every exam — you saved more than my GPA.”</p>
            <b>
              Leave a note anonymously <ArrowUpRight size={15} aria-hidden="true" />
            </b>
          </Link>
          <Link className="paper-note note-pink" href="/guestbook">
            <span className="pin" />
            <span className="note-label">
              <Heart size={14} aria-hidden="true" /> GUESTBOOK
            </span>
            <p>“If we ever forget how this started, let this place remind us.”</p>
            <b>
              Sign the guestbook <ArrowUpRight size={15} aria-hidden="true" />
            </b>
          </Link>
          <Link className="paper-note note-green" href="/time-capsule">
            <span className="pin" />
            <span className="note-label">
              <Sparkles size={14} aria-hidden="true" /> TIME CAPSULE
            </span>
            <p>“Dear future us, I hope we’re still laughing at the same silly things.”</p>
            <b>
              Write to the future <ArrowUpRight size={15} aria-hidden="true" />
            </b>
          </Link>
        </div>
      </section>

      <section className="projects-band" id="projects">
        <div className="section-wrap projects-inner">
          <div>
            <span className="eyebrow">BATCH PROJECTS</span>
            <h2>
              Built by the people
              <br />
              <em>in the room.</em>
            </h2>
            <p>From tiny experiments to ambitious ideas — a shelf for the things we made together.</p>
            <Link className="button button-outline" href="/projects">
              Explore our projects <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>

          <div className="projects-showcase">
            {projectsList.length > 0 ? (
              <div className="project-cards">
                {projectsList.map((proj, idx) => (
                  <article
                    key={proj.id}
                    className={`project-card ${idx === 0 ? "project-one" : idx === 1 ? "project-two" : "project-three"}`}
                  >
                    <div className="project-window">
                      {idx === 0 ? (
                        <Code2 size={24} aria-hidden="true" />
                      ) : idx === 1 ? (
                        <CalendarDays size={24} aria-hidden="true" />
                      ) : (
                        <Camera size={24} aria-hidden="true" />
                      )}
                    </div>
                    <h3>{proj.title}</h3>
                    <p>{proj.category}</p>
                  </article>
                ))}
              </div>
            ) : (
              <span className="project-demo">THE SHELF IS READY — SUBMIT THE FIRST BATCH PROJECT</span>
            )}
          </div>
        </div>
      </section>

      <section className="closing-section">
        <div className="closing-inner">
          <h2>
            One day, this will all be
            <br />
            <em>the good old days.</em>
          </h2>
          <p>
            So take the picture. Save the voice note. Write the stupid joke down.
            <br />
            The little things are the whole thing.
          </p>
          <Link className="button button-dark" href="/time-capsule">
            Leave something for later <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
          <span className="closing-doodle">with love, from all of us ♡</span>
        </div>
      </section>
      <Footer />
    </main>
  );
}
