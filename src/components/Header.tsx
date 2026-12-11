import React from "react";
import { useBanners } from "../context/BannerContext";
import {
  PanelsTopLeft,
  Palette,
  CalendarDays,
  FolderOpen,
  Calculator,
  Printer,
  RotateCcw,
} from "lucide-react";

interface HeaderProps {
  currentTab: "editor" | "schedule" | "library" | "calculator";
  onSelectTab: (tab: HeaderProps["currentTab"]) => void;
  onOpenExportModal: () => void;
  isEditingCampaign?: boolean;
}

const navigation = [
  { id: "editor", label: "Editor", icon: Palette },
  { id: "schedule", label: "Cronograma", icon: CalendarDays },
  { id: "library", label: "Minhas artes", icon: FolderOpen },
  { id: "calculator", label: "Custos", icon: Calculator },
] as const;

export const Header: React.FC<HeaderProps> = ({
  currentTab,
  onSelectTab,
  onOpenExportModal,
  isEditingCampaign = false,
}) => {
  const { artworks, activeArtwork, resetAllData } = useBanners();
  const hasExpiring = artworks.some(
    (a) =>
      a.status === "installed" &&
      a.scheduledReplaceDate &&
      new Date(a.scheduledReplaceDate).getTime() - Date.now() <= 4 * 86400000,
  );

  return (
    <header className="app-header">
      <a
        className="brand"
        href="#main-content"
        aria-label="FaixaPro — ir para o conteúdo"
      >
        <span className="brand-mark">
          <PanelsTopLeft size={22} strokeWidth={1.8} />
        </span>
        <span>
          <strong>
            Faixa<span className="text-amber-700">Pro</span>
          </strong>
          <small>Planejamento de banners</small>
        </span>
      </a>
      <nav className="main-nav" aria-label="Navegação principal">
        {navigation.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => onSelectTab(id)}
            aria-current={currentTab === id ? "page" : undefined}
          >
            <Icon size={17} strokeWidth={1.8} />
            <span>{label}</span>
            {id === "schedule" && hasExpiring && (
              <span
                className="notification-dot"
                role="img"
                aria-label="Há faixas com troca próxima ou vencida"
              />
            )}
          </button>
        ))}
      </nav>
      <div className="header-actions">
        <button
          className="reset-button"
          disabled={isEditingCampaign}
          onClick={() => {
            if (
              confirm(
                "Restaurar os dados de exemplo? Todas as alterações nas artes e no cronograma serão perdidas.",
              )
            )
              resetAllData();
          }}
          title="Restaurar dados de exemplo"
          aria-label="Restaurar dados de exemplo"
        >
          <RotateCcw size={17} />
        </button>
        <button
          className="export-button"
          onClick={onOpenExportModal}
          disabled={!activeArtwork || isEditingCampaign}
          title={
            isEditingCampaign ? "Conclua a campanha para exportar" : undefined
          }
        >
          <Printer size={17} />
          <span>Exportar para gráfica</span>
        </button>
      </div>
    </header>
  );
};
