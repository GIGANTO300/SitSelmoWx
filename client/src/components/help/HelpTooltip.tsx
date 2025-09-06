import { useState, ReactNode } from 'react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Button } from '@/components/ui/button';
import { HelpCircle, X } from 'lucide-react';
import { useHelp } from '@/contexts/HelpContext';

interface HelpTooltipProps {
  helpId: string;
  children?: ReactNode;
  showIcon?: boolean;
  position?: 'top' | 'bottom' | 'left' | 'right';
  trigger?: 'hover' | 'click';
  className?: string;
}

export default function HelpTooltip({ 
  helpId, 
  children, 
  showIcon = true, 
  position = 'top',
  trigger = 'hover',
  className = ''
}: HelpTooltipProps) {
  const { helpItems } = useHelp();
  const [isOpen, setIsOpen] = useState(false);
  
  const helpItem = helpItems.find(item => item.id === helpId);
  
  if (!helpItem) {
    return children ? <>{children}</> : null;
  }

  const handleOpenChange = (open: boolean) => {
    if (trigger === 'click') {
      setIsOpen(open);
    }
  };

  const triggerProps = trigger === 'hover' 
    ? { onMouseEnter: () => setIsOpen(true), onMouseLeave: () => setIsOpen(false) }
    : { onClick: () => setIsOpen(!isOpen) };

  return (
    <TooltipProvider>
      <Tooltip open={trigger === 'hover' ? undefined : isOpen} onOpenChange={handleOpenChange}>
        <TooltipTrigger asChild>
          <div className={`inline-flex items-center gap-1 ${className}`} {...triggerProps}>
            {children}
            {showIcon && (
              <Button
                variant="ghost"
                size="sm"
                className="h-4 w-4 p-0 hover:bg-blue-100"
                data-testid={`help-tooltip-${helpId}`}
              >
                <HelpCircle className="h-3 w-3 text-blue-600" />
              </Button>
            )}
          </div>
        </TooltipTrigger>
        <TooltipContent side={position} className="max-w-sm">
          <div className="space-y-2">
            <div className="flex items-start justify-between">
              <h4 className="font-semibold text-sm">{helpItem.title}</h4>
              {trigger === 'click' && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-4 w-4 p-0 ml-2"
                  onClick={() => setIsOpen(false)}
                >
                  <X className="h-3 w-3" />
                </Button>
              )}
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {helpItem.content}
            </p>
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

// Wrapper component for easy integration
export function HelpIcon({ 
  helpId, 
  className = "ml-1" 
}: { 
  helpId: string; 
  className?: string; 
}) {
  return (
    <HelpTooltip helpId={helpId} showIcon={true} className={className}>
    </HelpTooltip>
  );
}

// Wrapper component for labels with help
export function LabelWithHelp({ 
  children, 
  helpId, 
  className = "" 
}: { 
  children: ReactNode; 
  helpId: string; 
  className?: string; 
}) {
  return (
    <HelpTooltip helpId={helpId} showIcon={true} className={className}>
      {children}
    </HelpTooltip>
  );
}