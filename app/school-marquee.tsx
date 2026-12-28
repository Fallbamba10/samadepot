import Image from "next/image";

const SCHOOLS = [
  { name: "UCAD", logo: "/logos/ucad.jpeg" },
  { name: "ISM", logo: "/logos/ism.jpg" },
  { name: "Sonatel Academy", logo: "/logos/sa.jpeg" },
  { name: "UGB", logo: "/logos/ugb.jpeg" },
  { name: "CESAG", logo: "/logos/cesag.png" },
  { name: "CTIC", logo: "/logos/ctic.webp" },
  { name: "UADB", logo: "/logos/UAD.png" },
  { name: "ESP", logo: "/logos/esp.jpg" },
  { name: "ISEG", logo: "/logos/iseg.jpg" },
  { name: "Univ. de Thiès", logo: "/logos/thies.jpg" },
  { name: "Sup'Management", logo: "/logos/sim.jpeg" },
  { name: "UASZ Ziguinchor", logo: "/logos/ziguinchor.png" },
  { name: "3iL Ingénieurs", logo: "/logos/3il.png" },
];

function LogoRow({ hidden = false }: { hidden?: boolean }) {
  return (
    <ul className="flex shrink-0 items-center gap-14 pr-14" aria-hidden={hidden || undefined}>
      {SCHOOLS.map((school) => (
        <li key={school.name} className="flex h-12 shrink-0 items-center justify-center">
          <Image
            src={school.logo}
            alt={hidden ? "" : school.name}
            width={140}
            height={48}
            className="h-10 w-auto max-w-[140px] object-contain opacity-70 mix-blend-multiply grayscale"
          />
        </li>
      ))}
    </ul>
  );
}

export function SchoolMarquee() {
  return (
    <div className="overflow-hidden border-y border-slate-100 bg-white py-6">
      <p className="mb-5 text-center text-[11px] font-bold uppercase tracking-widest text-slate-500">
        Conçu pour les institutions comme les vôtres
      </p>
      <div className="overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
        {/* Deux rangées identiques : la 2e (cachée aux lecteurs d'écran) assure la boucle continue.
            Défilement arrêté si l'utilisateur a demandé à réduire les animations. */}
        <div className="flex w-max animate-marquee [animation-duration:40s] motion-reduce:animate-none">
          <LogoRow />
          <LogoRow hidden />
        </div>
      </div>
    </div>
  );
}
