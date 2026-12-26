export type DemoId = 'library' | 'motion' | 'workflow' | 'source' | 'details';

type Project = {
  label: string;
  title: string;
  steps: readonly string[];
  facts: readonly (readonly [string, string])[];
};

// Project details shown in the dialog that each section's "Lihat detail"
// button opens. Keys match the data-demo value on the buttons.
const projects: Record<DemoId, Project> = {
  library: {
    label: 'proyek 01 · tugas akhir',
    title: 'Struktur SRPMK Gedung A FH UGM',
    steps: [
      'Menganalisis desain struktur bangunan gedung dengan Sistem Rangka Pemikul Momen Khusus (SRPMK).',
      'Objek studi: Gedung A Fakultas Hukum Universitas Gadjah Mada.',
      'Disusun sebagai tugas akhir D3 Teknik Sipil Universitas Sebelas Maret.',
    ],
    facts: [
      ['Peran', 'Penulis tugas akhir'],
      ['Institusi', 'Universitas Sebelas Maret'],
      ['Periode', 'Lulus Juli 2026'],
      ['Topik', 'Analisis desain struktur gedung'],
    ],
  },
  motion: {
    label: 'proyek 02 · kemendikdasmen',
    title: 'Revitalisasi SD Jawa Tengah',
    steps: [
      'Mengawasi pelaksanaan revitalisasi fisik bangunan SD agar sesuai spesifikasi teknis dan target waktu.',
      'Meninjau lapangan dan menginterpretasikan gambar kerja untuk memastikan pelaksanaan sesuai rencana.',
      'Menyusun laporan progres mingguan dan bulanan, serta berkoordinasi dengan pihak sekolah dan pengawas lapangan.',
    ],
    facts: [
      ['Peran', 'Tim Fasilitator'],
      ['Instansi', 'Kementerian Pendidikan Dasar dan Menengah'],
      ['Lokasi', 'Cilacap & Kebumen, Jawa Tengah'],
      ['Periode', 'Juli – Desember 2026'],
    ],
  },
  workflow: {
    label: 'proyek 03 · magang',
    title: 'Perumahan Serpong Natura City',
    steps: [
      'Mengamati alur pelaksanaan konstruksi bangunan rumah tinggal secara berkala.',
      'Membantu memeriksa kesesuaian progres fisik di lapangan dengan target harian.',
      'Mendukung tim kantor merapikan dokumen administrasi proyek dan pencatatan data lapangan.',
    ],
    facts: [
      ['Peran', 'Mahasiswa magang'],
      ['Perusahaan', 'PT Bojong Indah Mandiri'],
      ['Lokasi', 'Tangerang, Banten'],
      ['Periode', 'Februari – Juni 2025'],
    ],
  },
  source: {
    label: 'proyek 04 · magang',
    title: 'Jalan Tol Solo–Yogya–NYIA',
    steps: [
      'Membantu menelaah metode pelaksanaan konstruksi jalan tol pada paket Klaten–Purwomartani.',
      'Memeriksa kesesuaian gambar kerja (shop drawing) dengan kondisi riil di lokasi proyek.',
      'Memantau penerapan standar K3 dan pemenuhan mutu beton sesuai spesifikasi teknis.',
    ],
    facts: [
      ['Peran', 'Mahasiswa magang'],
      ['Perusahaan', 'PT Adhi Karya (Persero) Tbk'],
      ['Paket', 'Seksi 1 Paket 1.2, Klaten'],
      ['Periode', 'Juli – Agustus 2025'],
    ],
  },
  details: {
    label: 'keahlian',
    title: 'Perangkat Kerja',
    steps: [
      'Software teknik dan BIM: AutoCAD, Revit, Cubicost, SAP2000, ETABS.',
      'Software manajerial: Microsoft Project, Microsoft Excel, Microsoft Word.',
      'Keahlian teknis: estimasi biaya (RAB), manajemen konstruksi, perhitungan volume, pelaksanaan lapangan gedung.',
    ],
    facts: [
      ['Gambar & BIM', 'AutoCAD, Revit'],
      ['Struktur', 'SAP2000, ETABS'],
      ['Estimasi', 'Cubicost, Excel'],
      ['Bahasa', 'Indonesia, Inggris (dasar)'],
    ],
  },
};

function HandDrawnRule() {
  return (
    <svg viewBox="0 0 325 5" className="origin-left" aria-hidden="true">
      <path
        d="M323.81 1.93c-.93-.07-5.82-.05-13.08-.03H14.2c-2-.04-6.87-.02-13.52 0-1.1 0-4.44-.14-3.82.62.14.19.48.31.82.31h322.81c1.9 0 1.49-.86.14-.91Z"
        fill="#5b5b5b"
      />
    </svg>
  );
}

export default function DemoContent({ id }: { id: DemoId }) {
  const project = projects[id];
  return (
    <>
      <div className="mb-16 tracking-2 leading-0.9 text-24 text-[#5B5B5B] font-architect inline-block">
        <HandDrawnRule />
        {project.label}
        <HandDrawnRule />
      </div>
      <h2 className="pf-project-title font-f37 font-500 leading-0.9 text-black mb-24">
        {project.title}
      </h2>
      <ol className="font-graphik list-decimal list-outside ml-22 text-18 text-[#636363] -tracking-3 leading-1.15 mb-32 flex flex-col gap-8">
        {project.steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      <dl className="pf-facts mb-8 font-graphik -tracking-2">
        {project.facts.map(([term, value]) => (
          <div key={term}>
            <dt className="font-architect text-16 text-[#8D8D8D] leading-1">
              {term}
            </dt>
            <dd className="text-18 text-[#212121] font-500 leading-1.15">
              {value}
            </dd>
          </div>
        ))}
      </dl>
    </>
  );
}
