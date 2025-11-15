import Image from 'next/image';
import type { SVGProps } from 'react';

export function Logo(props: Omit<SVGProps<SVGSVGElement>, 'src'> & { className?: string }) {
  // The user will need to place their logo.png in the `public` directory.
  return (
    <div className={props.className} style={{ position: 'relative' }}>
      <Image
        src="/logo.png"
        alt="SupInternat Logo"
        fill
        sizes="32px"
        style={{ objectFit: 'contain' }}
        priority
      />
    </div>
  );
}
