import React, { ReactElement } from 'react';
import { SubCategories } from '@/modules/sidebar/types/typings';

export type TopBarActionItemProps = {
  name: string;
  route: string;
  icon: ReactElement;
};

export interface TopBarActionsProps {
  actionList: TopBarActionItemProps[];
}

export enum TopBarVariant {
  FULL = 'FULL',
  MEDIUM = 'MEDIUM',
  COMPACT = 'COMPACT',
}

export interface MenuItem {
  id: number;
  label: string;
  icon: React.ReactNode;
  link?: string;
  subCategories?: Partial<MenuItem>[];
  show?: boolean;
}

export interface SidebarItemType {
  id: number;
  label: string;
  icon?: React.ReactNode;
  link: string;
  subCategories?: Partial<SubCategories>[];
  testId?: string;
  assist?: string;
  show?: boolean;
  mobileOnly?: boolean;
  type?: string;
}

export interface SidebarItemProps {
  item: MenuItem;
  isActive: boolean;
  isSubItem?: boolean;
  sidebarCollapsed?: boolean;
  showSubItems?: boolean;
  onToggleSubItems?: () => void;
  onItemClick: (link: string) => void;
  index?: number;
  activeSubItemIndex?: number | undefined;
  testId?: string;
  onIconHover?: (item: MenuItem, anchorEl: HTMLElement) => void;
  onIconLeave?: () => void;
}
