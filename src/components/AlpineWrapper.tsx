import { useEffect, useRef, ReactNode } from 'react';

interface AlpineWrapperProps {
  children: ReactNode;
  xData?: string;
  xOnClickOutside?: string;
  className?: string;
}

export default function AlpineWrapper({ 
  children, 
  xData, 
  xOnClickOutside, 
  className 
}: AlpineWrapperProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (ref.current && window.Alpine) {
      if (xData) {
        ref.current.setAttribute('x-data', xData);
      }
      if (xOnClickOutside) {
        ref.current.setAttribute('x-on:click.outside', xOnClickOutside);
      }
      window.Alpine.initTree(ref.current);
    }
  }, [xData, xOnClickOutside]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
