export interface ComponentLoaderProps {
  name: string;
  hasReTrigger?: boolean;
  classNameComponentContainer?: string;
  showV0Button?: boolean;
}

export interface ComponentPreviewProps {
  name: string;
  hasReTrigger?: boolean;
  classNameComponentContainer?: string;
  showV0Button?: boolean;
}

export interface ComponentSourceProps {
  name: string;
  expandButtonTitle?: string;
  defaultExpanded?: boolean;
  maxHeight?: string;
  className?: string;
}
