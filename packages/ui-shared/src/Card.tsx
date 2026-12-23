import React from 'react';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  hoverable?: boolean;
}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className = '', hoverable = false, children, ...props }, ref) => {
    const baseClass = 'bg-white rounded-xl border border-slate-100 shadow-sm p-6 transition-all duration-200';
    const hoverClass = hoverable ? 'hover:shadow-md hover:translate-y-[-2px]' : '';
    
    return (
      <div
        ref={ref}
        className={`${baseClass} ${hoverClass} ${className}`}
        {...props}
      >
        {children}
      </div>
    );
  }
);

Card.displayName = 'Card';
