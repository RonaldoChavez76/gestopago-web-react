import { useEffect, useState } from 'react';
import {
  Droplets,
  Film,
  Gamepad2,
  Gift,
  Landmark,
  ReceiptText,
  ShieldCheck,
  Smartphone,
  Tv,
  Wifi,
  Zap,
} from 'lucide-react';
import type { CatalogProduct } from '../models/product';

export interface ProductVisualBadgeProps {
  producto: CatalogProduct;
  size?: 'md' | 'lg';
}

const urlsLogoFallidas = new Set<string>();

export function limpiarCacheLogosFallidos(): void {
  urlsLogoFallidas.clear();
}

interface IdentidadMarca {
  sigla: string;
  subtitulo?: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
  icono:
    | 'smartphone'
    | 'gift'
    | 'zap'
    | 'wifi'
    | 'receipt'
    | 'film'
    | 'gamepad'
    | 'tv'
    | 'droplets'
    | 'landmark'
    | 'shield';
}

function extraerMonograma(servicio: string, nombre: string): string {
  const fuente = servicio && servicio !== 'GestoPago' && servicio !== 'GestoPago Servicios'
    ? servicio
    : nombre;
  const limpia = fuente
    .replace(/[^A-Za-zÁÉÍÓÚáéíóúÑñ0-9 ]/g, ' ')
    .trim();
  if (!limpia) return 'GP';
  const palabras = limpia.split(/\s+/).filter(Boolean);
  if (palabras.length === 1) {
    return palabras[0].slice(0, 4).toUpperCase();
  }
  return palabras
    .slice(0, 3)
    .map((p) => p[0])
    .join('')
    .toUpperCase();
}

function resolverIdentidadMarca(producto: CatalogProduct): IdentidadMarca {
  const upper = `${producto.servicio} ${producto.nombre}`.toUpperCase();

  if (upper.includes('TELCEL') || upper.includes('AMIGO')) {
    return {
      sigla: 'TELCEL',
      bgClass: 'bg-[#00338D]',
      textClass: 'text-white',
      borderClass: 'border-[#002669]',
      icono: 'smartphone',
    };
  }
  if (upper.includes('AT&T') || upper.includes('AT-T')) {
    return {
      sigla: 'AT&T',
      bgClass: 'bg-[#009FDB]',
      textClass: 'text-white',
      borderClass: 'border-[#007FB0]',
      icono: 'smartphone',
    };
  }
  if (upper.includes('MOVISTAR')) {
    return {
      sigla: 'MOVI',
      subtitulo: '5G',
      bgClass: 'bg-[#019DF4]',
      textClass: 'text-white',
      borderClass: 'border-[#0284C7]',
      icono: 'smartphone',
    };
  }
  if (upper.includes('UNEFON')) {
    return {
      sigla: 'UNEFON',
      bgClass: 'bg-[#FFD100]',
      textClass: 'text-slate-900',
      borderClass: 'border-amber-400',
      icono: 'smartphone',
    };
  }
  if (upper.includes('BAIT')) {
    return {
      sigla: 'BAIT',
      bgClass: 'bg-[#FACC15]',
      textClass: 'text-slate-950',
      borderClass: 'border-yellow-500',
      icono: 'smartphone',
    };
  }
  if (upper.includes('VIRGIN')) {
    return {
      sigla: 'VIRGIN',
      bgClass: 'bg-[#E11D48]',
      textClass: 'text-white',
      borderClass: 'border-rose-700',
      icono: 'smartphone',
    };
  }
  if (upper.includes('PILLOFON')) {
    return {
      sigla: 'PILLO',
      bgClass: 'bg-[#6D28D9]',
      textClass: 'text-white',
      borderClass: 'border-violet-800',
      icono: 'smartphone',
    };
  }
  if (upper.includes('APP STORE') || upper.includes('ITUNES')) {
    return {
      sigla: 'APP',
      subtitulo: 'STORE',
      bgClass: 'bg-gradient-to-br from-sky-500 to-blue-700',
      textClass: 'text-white',
      borderClass: 'border-blue-700',
      icono: 'gift',
    };
  }
  if (upper.includes('AMAZON')) {
    return {
      sigla: 'AMZN',
      bgClass: 'bg-[#232F3E]',
      textClass: 'text-[#FF9900]',
      borderClass: 'border-slate-800',
      icono: 'gift',
    };
  }
  if (upper.includes('NETFLIX')) {
    return {
      sigla: 'NFLX',
      bgClass: 'bg-[#141414]',
      textClass: 'text-[#E50914]',
      borderClass: 'border-neutral-800',
      icono: 'tv',
    };
  }
  if (upper.includes('SPOTIFY')) {
    return {
      sigla: 'SPOT',
      bgClass: 'bg-[#1DB954]',
      textClass: 'text-slate-950',
      borderClass: 'border-emerald-600',
      icono: 'gift',
    };
  }
  if (upper.includes('XBOX') || upper.includes('GAME PASS') || upper.includes('MINECOINS')) {
    return {
      sigla: 'XBOX',
      bgClass: 'bg-[#107C10]',
      textClass: 'text-white',
      borderClass: 'border-green-800',
      icono: 'gamepad',
    };
  }
  if (upper.includes('PLAYSTATION')) {
    return {
      sigla: 'PSN',
      bgClass: 'bg-[#00439C]',
      textClass: 'text-white',
      borderClass: 'border-blue-900',
      icono: 'gamepad',
    };
  }
  if (upper.includes('NINTENDO')) {
    return {
      sigla: 'NINT',
      bgClass: 'bg-[#E60012]',
      textClass: 'text-white',
      borderClass: 'border-red-700',
      icono: 'gamepad',
    };
  }
  if (
    upper.includes('ROBLOX') ||
    upper.includes('FREE FIRE') ||
    upper.includes('FORTNITE') ||
    upper.includes('BLIZZARD') ||
    upper.includes('RAZER')
  ) {
    return {
      sigla: extraerMonograma(producto.servicio, producto.nombre),
      bgClass: 'bg-indigo-900',
      textClass: 'text-cyan-300',
      borderClass: 'border-indigo-700',
      icono: 'gamepad',
    };
  }
  if (upper.includes('GOOGLE')) {
    return {
      sigla: 'PLAY',
      bgClass: 'bg-[#0F9D58]',
      textClass: 'text-white',
      borderClass: 'border-emerald-700',
      icono: 'gift',
    };
  }
  if (upper.includes('YOUTUBE')) {
    return {
      sigla: 'YT',
      subtitulo: 'PRO',
      bgClass: 'bg-[#FF0000]',
      textClass: 'text-white',
      borderClass: 'border-red-700',
      icono: 'tv',
    };
  }
  if (upper.includes('VIX')) {
    return {
      sigla: 'ViX',
      bgClass: 'bg-[#FF5900]',
      textClass: 'text-white',
      borderClass: 'border-orange-600',
      icono: 'tv',
    };
  }
  if (upper.includes('CINEPOLIS') || upper.includes('CINÉPOLIS')) {
    return {
      sigla: 'CINE',
      subtitulo: 'VIP',
      bgClass: 'bg-[#0B2265]',
      textClass: 'text-[#FACC15]',
      borderClass: 'border-blue-950',
      icono: 'film',
    };
  }
  if (upper.includes('CINEMEX') || upper.includes('CINEDOT')) {
    return {
      sigla: upper.includes('CINEDOT') ? 'CDOT' : 'CMX',
      bgClass: 'bg-[#CE1126]',
      textClass: 'text-white',
      borderClass: 'border-red-800',
      icono: 'film',
    };
  }
  if (upper.includes('STARBUCKS')) {
    return {
      sigla: 'SBX',
      bgClass: 'bg-[#00704A]',
      textClass: 'text-white',
      borderClass: 'border-emerald-800',
      icono: 'gift',
    };
  }
  if (upper.includes('KRISPY')) {
    return {
      sigla: 'KK',
      bgClass: 'bg-[#006937]',
      textClass: 'text-white',
      borderClass: 'border-emerald-800',
      icono: 'gift',
    };
  }
  if (upper.includes('CFE') || upper.includes('LUZ')) {
    return {
      sigla: 'CFE',
      bgClass: 'bg-[#008E5A]',
      textClass: 'text-white',
      borderClass: 'border-emerald-700',
      icono: 'zap',
    };
  }
  if (upper.includes('TELMEX')) {
    return {
      sigla: 'TLMX',
      bgClass: 'bg-[#0066B3]',
      textClass: 'text-white',
      borderClass: 'border-sky-800',
      icono: 'wifi',
    };
  }
  if (upper.includes('TOTALPLAY')) {
    return {
      sigla: 'TPLAY',
      bgClass: 'bg-slate-900',
      textClass: 'text-fuchsia-300',
      borderClass: 'border-slate-800',
      icono: 'wifi',
    };
  }
  if (upper.includes('IZZI')) {
    return {
      sigla: 'IZZI',
      bgClass: 'bg-[#FF0066]',
      textClass: 'text-white',
      borderClass: 'border-pink-700',
      icono: 'wifi',
    };
  }
  if (upper.includes('MEGACABLE')) {
    return {
      sigla: 'MEGA',
      bgClass: 'bg-[#0055A5]',
      textClass: 'text-white',
      borderClass: 'border-blue-800',
      icono: 'wifi',
    };
  }
  if (upper.includes('SKY') || upper.includes('VETV') || upper.includes('DISH') || upper.includes('STARTV')) {
    return {
      sigla: upper.includes('DISH') ? 'DISH' : upper.includes('STARTV') ? 'STV' : 'SKY',
      bgClass: upper.includes('DISH') ? 'bg-[#D91E18]' : 'bg-[#0033A0]',
      textClass: 'text-white',
      borderClass: 'border-slate-700',
      icono: 'tv',
    };
  }
  if (upper.includes('TELEVIA') || upper.includes('TELEVÍA') || upper.includes('EASYTRIP')) {
    return {
      sigla: 'TAG',
      bgClass: 'bg-[#0284C7]',
      textClass: 'text-white',
      borderClass: 'border-sky-700',
      icono: 'receipt',
    };
  }
  if (upper.includes('COPPEL') || upper.includes('ELEKTRA')) {
    return {
      sigla: upper.includes('COPPEL') ? 'CPPL' : 'ELKT',
      bgClass: 'bg-[#FFDD00]',
      textClass: 'text-[#004B87]',
      borderClass: 'border-amber-400',
      icono: 'receipt',
    };
  }
  if (upper.includes('KASPERSKY') || upper.includes('NORTON') || upper.includes('MCAFEE') || upper.includes('BITDEFENDER')) {
    return {
      sigla: extraerMonograma(producto.servicio, producto.nombre),
      bgClass: 'bg-teal-900',
      textClass: 'text-emerald-200',
      borderClass: 'border-teal-700',
      icono: 'shield',
    };
  }
  if (upper.includes('AGUA') || upper.includes('DRENAJE') || upper.includes('AGUAKAN')) {
    return {
      sigla: 'AGUA',
      bgClass: 'bg-cyan-700',
      textClass: 'text-white',
      borderClass: 'border-cyan-800',
      icono: 'droplets',
    };
  }
  if (upper.includes('GOBIERNO') || upper.includes('TESORERIA') || upper.includes('INFONAVIT') || upper.includes('AFORE')) {
    return {
      sigla: upper.includes('INFONAVIT') ? 'INFO' : upper.includes('AFORE') ? 'AFOR' : 'GOB',
      bgClass: 'bg-[#691C32]',
      textClass: 'text-amber-200',
      borderClass: 'border-[#4E1324]',
      icono: 'landmark',
    };
  }

  const monograma = extraerMonograma(producto.servicio, producto.nombre);
  if (producto.categoria === 'Recargas Telefónicas') {
    return {
      sigla: monograma,
      bgClass: 'bg-primario-suave',
      textClass: 'text-primario-oscuro',
      borderClass: 'border-primario/30',
      icono: 'smartphone',
    };
  }
  if (producto.categoria === 'Entretenimiento y Pines') {
    return {
      sigla: monograma,
      bgClass: 'bg-purple-100',
      textClass: 'text-purple-900',
      borderClass: 'border-purple-300',
      icono: 'gift',
    };
  }
  return {
    sigla: monograma,
    bgClass: 'bg-slate-100',
    textClass: 'text-slate-800',
    borderClass: 'border-slate-300',
    icono: 'receipt',
  };
}

function IconoCategoria({
  icono,
  className,
}: {
  icono: IdentidadMarca['icono'];
  className: string;
}) {
  switch (icono) {
    case 'smartphone':
      return <Smartphone className={className} />;
    case 'gift':
      return <Gift className={className} />;
    case 'zap':
      return <Zap className={className} />;
    case 'wifi':
      return <Wifi className={className} />;
    case 'film':
      return <Film className={className} />;
    case 'gamepad':
      return <Gamepad2 className={className} />;
    case 'tv':
      return <Tv className={className} />;
    case 'droplets':
      return <Droplets className={className} />;
    case 'landmark':
      return <Landmark className={className} />;
    case 'shield':
      return <ShieldCheck className={className} />;
    default:
      return <ReceiptText className={className} />;
  }
}

export function ProductVisualBadge({ producto, size = 'md' }: ProductVisualBadgeProps) {
  const marca = resolverIdentidadMarca(producto);
  const urlActual = producto.logoUrl;
  const [errorCarga, setErrorCarga] = useState<boolean>(() =>
    Boolean(urlActual && urlsLogoFallidas.has(urlActual)),
  );

  useEffect(() => {
    setErrorCarga(Boolean(urlActual && urlsLogoFallidas.has(urlActual)));
  }, [urlActual]);

  const sizeClass = size === 'lg' ? 'w-14 h-14 rounded-2xl' : 'w-12 h-12 rounded-xl';
  const microIconClass = size === 'lg' ? 'w-3.5 h-3.5' : 'w-3 h-3';
  const fontClass =
    marca.sigla.length >= 5
      ? 'text-[9px] tracking-tight'
      : marca.sigla.length === 4
        ? 'text-[10px] tracking-tight'
        : 'text-xs tracking-wide';

  if (urlActual && !errorCarga) {
    return (
      <div
        className={`shrink-0 flex items-center justify-center border border-borde bg-white p-1.5 overflow-hidden ${sizeClass}`}
      >
        <img
          src={urlActual}
          alt={`Logo de ${producto.servicio}`}
          loading="lazy"
          decoding="async"
          onError={() => {
            urlsLogoFallidas.add(urlActual);
            setErrorCarga(true);
          }}
          className="w-full h-full object-contain"
        />
      </div>
    );
  }

  return (
    <div
      aria-label={`Insignia de ${producto.servicio}`}
      className={`shrink-0 flex flex-col items-center justify-center border shadow-2xs select-none overflow-hidden px-1 ${sizeClass} ${marca.bgClass} ${marca.textClass} ${marca.borderClass}`}
    >
      <IconoCategoria icono={marca.icono} className={`${microIconClass} opacity-90 mb-0.5`} />
      <span className={`font-black leading-none text-center ${fontClass}`}>{marca.sigla}</span>
      {marca.subtitulo && (
        <span className="text-[8px] font-bold leading-none opacity-85 mt-0.5">
          {marca.subtitulo}
        </span>
      )}
    </div>
  );
}
