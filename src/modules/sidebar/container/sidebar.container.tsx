import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import { useSelector } from 'react-redux';
import { Typography } from 'shyftlabs-dsl';
import { Popover, useMediaQuery } from '@mui/material';
import ROUTES from '@/common/routes';
import { IRootState } from '@/redux/reducers';
import { SidebarItemType } from '@/types/topbar';
import { useSidebarMenuList, isActiveRoute } from '../helper/sidebar.helper';
import SidebarSection from '../components/sidebar-section.component';
import styles from '../styles/sidebar.module.scss';
import { SidebarContainer, ScrollableContent } from '../helper/sidebar.styled.component';

const SidebarComponent: React.FC = () => {
  const [expandedItems, setExpandedItems] = useState<Set<number>>(new Set());
  const router = useRouter();
  const sidebarRef = useRef<HTMLDivElement>(null);
  const isLowHeight = () => useMediaQuery(`(max-height: 600px)`);

  const isActive = (link: string) => isActiveRoute(router, link);

  const [popperItem, setPopperItem] = useState<SidebarItemType & { anchorEl: HTMLElement }>();
  const isSidebarCollapsed = useSelector((state: IRootState) => state?.common?.headerbarCollapsIcon);

  const isInsightActive = (id: string) => router.asPath === `/insights/${id}`;

  const handleItemClick = (item: any) => {
    if (item.link === ROUTES.INSIGHTS && item.subCategories && item.subCategories.length > 0) {
      router.push(`${ROUTES.INSIGHTS}/${item.subCategories[0].id}`);
    } else if (item.link === ROUTES.SOCIAL_CAMPAIGNS.BASE) {
      router.replace({ pathname: ROUTES.SOCIAL_CAMPAIGNS.BASE, query: {} });
    } else {
      router.push(item.link);
    }
  };

  const toggleSubItems = (id: number) => {
    setExpandedItems(prev => {
      const newSet = new Set<number>();
      if (prev.has(id)) {
        return newSet;
      } else {
        newSet.add(id);
        return newSet;
      }
    });
  };

  const { MenuItems } = useSidebarMenuList();

  const getActiveSubItemIndex = (subCategories: any[] | undefined): number => {
    if (!subCategories) return -1;
    return subCategories.findIndex(subItem => isActive(subItem.link));
  };

  useEffect(() => {
    MenuItems.forEach((item: any) => {
      if (item.subCategories?.some((subItem: any) => isActiveRoute(router, subItem.link))) {
        setExpandedItems(prev => new Set(prev).add(item.id));
        return;
      }

      if (item.subCategories?.length > 0) {
        const isOnRelatedPage = item.subCategories.some((subItem: any) => isActiveRoute(router, subItem.link));
        if (isOnRelatedPage) {
          setExpandedItems(prev => new Set(prev).add(item.id));
        }
      }
    });
  }, [router.asPath]);

  const handleInsightSubItemClick = (id: number) => {
    const basePath = '/insights';
    const path = `${basePath}/${id}`;
    router.push(path);
  };

  const handlePopperClose = () => {
    setPopperItem(undefined);
  };

  const handleIconHover = (item: any, anchorEl: HTMLElement) => {
    if (item && item.subCategories && item.subCategories.length > 0) {
      setPopperItem({ ...(item as SidebarItemType), anchorEl });
    }
  };

  const handleIconLeave = () => {
    setTimeout(() => {
      const popoverElement = document.querySelector('.MuiPopover-paper');
      if (popoverElement && popoverElement.matches(':hover')) {
        return;
      }
      setPopperItem(undefined);
    }, 1000);
  };

  const sidebarSectionProps = {
    getActiveSubItemIndex,
    expandedItems,
    collapsed: isSidebarCollapsed,
    isSidebarCollapsed,
    isActive,
    toggleSubItems,
    handleItemClick,
    isInsightActive,
    handleInsightSubItemClick,
    onIconHover: handleIconHover,
    onIconLeave: handleIconLeave,
  };

  return (
    <>
      <SidebarContainer ref={sidebarRef} collapsed={isSidebarCollapsed} data-testId="">
        <ScrollableContent>
          <div>
            <SidebarSection
              menuItems={MenuItems.filter(el => el.id < 90 && el.position !== 'bottom')}
              {...sidebarSectionProps}
            />
            <SidebarSection
              menuItems={MenuItems.filter(el => el.id > 90 && el.position !== 'bottom')}
              {...sidebarSectionProps}
            />
          </div>
          <SidebarSection
            menuItems={MenuItems.filter(el => el.position === 'bottom')}
            {...sidebarSectionProps}
            classNames={isLowHeight() ? styles.bottomSectionRelative : styles.bottomSection}
          />
        </ScrollableContent>
      </SidebarContainer>

      <Popover
        open={!!popperItem?.id && !!popperItem?.subCategories && popperItem?.subCategories?.length > 0}
        anchorEl={popperItem?.anchorEl}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'left' }}
        onClose={handlePopperClose}
        disableRestoreFocus
        disableAutoFocus
        PaperProps={{
          className: styles.popper_paper,
          onMouseLeave: () => {
            setPopperItem(undefined);
          },
        }}
      >
        <div className={styles.popper_menu_container}>
          {popperItem?.subCategories
            ?.filter(subItem => subItem.show !== false)
            ?.map(item => (
              <button
                className={styles.popper_menu_item}
                key={item.id}
                type="button"
                onClick={() => {
                  if (popperItem.link === ROUTES.INSIGHTS) {
                    handleInsightSubItemClick(item?.id as number);
                  } else {
                    handleItemClick(item);
                  }
                  handlePopperClose();
                }}
              >
                <Typography variant="body-regular">{item.label}</Typography>
              </button>
            ))}
        </div>
      </Popover>
    </>
  );
};

export default SidebarComponent;
