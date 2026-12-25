import { profile } from '../content/profile';

// The sheets themselves hang in the 3D scene; this gives the walk along the
// wall its scroll length and its text for screen readers.
export default function IntroductionSection() {
  const { education } = profile;
  return (
    <section
      id="perkenalan"
      data-motion-ref="IntroductionSection.section"
      className="pf-introduction"
      aria-label="Perkenalan"
    >
      <div className="sr-only">
        <h2>Perkenalan</h2>
        <p>{profile.intro}</p>
        <p>Terbuka untuk posisi {profile.openTo}.</p>
        <h3>Pendidikan</h3>
        <p>
          {education.degree}, {education.school}, {education.period}, IPK{' '}
          {education.gpa}. Tugas akhir: {education.thesis}
        </p>
        <h3>Pengalaman</h3>
        <ul>
          {profile.experience.map((entry) => (
            <li key={entry[1]}>{entry.join(', ')}</li>
          ))}
        </ul>
        <h3>Keahlian</h3>
        <p>{[...profile.skills, ...profile.software].join(', ')}</p>
        <p>Kontak: {profile.contact.join(', ')}</p>
        <h3>Sertifikasi SKK BNSP</h3>
        <ul>
          {profile.certificates.map((entry) => (
            <li key={entry[0]}>{entry.filter(Boolean).join(', ')}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
