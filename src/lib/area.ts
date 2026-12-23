// Ukuran dalam meter (perkiraan). x: kanan, z: depan. Ganti dengan denah asli.
export const AREA = [
  {
    id: "masjid",
    nama: "Masjid",
    ket: "Pusat ibadah dan halaqah.",
    x: 0,
    z: -4,
    w: 4,
    d: 3,
    h: 2.4,
    warna: "#e8e2d4",
  },
  {
    id: "asrama",
    nama: "Asrama",
    ket: "Tempat tinggal santri.",
    x: -5,
    z: 1,
    w: 2.5,
    d: 5,
    h: 1.8,
    warna: "#c9a227",
  },
  {
    id: "kelas",
    nama: "Ruang kelas",
    ket: "Belajar diniyah dan umum.",
    x: 5,
    z: 1,
    w: 2.5,
    d: 5,
    h: 1.6,
    warna: "#2f7d5b",
  },
];

export type Area = (typeof AREA)[number];
