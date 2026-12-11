/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Plus, ListPlus } from "lucide-react";
import { CampaignBuilder } from "./components/Campaign/CampaignBuilder";
import {
  applyCampaignChanges,
  buildCampaignDesign,
} from "./utils/campaignBuilder";
import { BannerProvider, useBanners } from "./context/BannerContext";
import { Header } from "./components/Header";
import { BannerCanvas } from "./components/Editor/BannerCanvas";
import { BannerSidebar } from "./components/Editor/BannerSidebar";
import { ScheduleManager } from "./components/Schedule/ScheduleManager";
import { ArtworkLibrary } from "./components/Library/ArtworkLibrary";
import { PrintCalculator } from "./components/Calculator/PrintCalculator";
import { PrintExportModal } from "./components/Export/PrintExportModal";
import { BackgroundRemoverModal } from "./components/Editor/BackgroundRemoverModal";
import { BannerArtwork, CampaignBrief } from "./types/banner";

const MainApp: React.FC = () => {
  const {
    activeArtwork,
    setActiveArtworkId,
    createNewArtwork,
    artworks,
    locations,
    updateArtworkDesign,
    bgRemoverTarget,
    closeBgRemover,
    applyBgRemoverResult,
  } = useBanners();

  const [currentTab, setCurrentTab] = useState<
    "editor" | "schedule" | "library" | "calculator"
  >("editor");
  const [campaignSession, setCampaignSession] = useState<{
    key: string;
    locationId?: string;
    artworkId?: string;
  } | null>(null);
  const [campaignDirty, setCampaignDirty] = useState(false);
  const [exportModalArt, setExportModalArt] = useState<BannerArtwork | null>(
    null,
  );

  const handleOpenEditorForArt = (artId: string) => {
    setActiveArtworkId(artId);
    setCurrentTab("editor");
  };

  const openCampaign = (locationId?: string, artworkId?: string) => {
    setCurrentTab("editor");
    setCampaignDirty(false);
    setCampaignSession({ key: crypto.randomUUID(), locationId, artworkId });
  };
  const leaveCampaign = () => {
    if (
      campaignSession &&
      campaignDirty &&
      !confirm(
        "Descartar as alterações desta criação? A arte salva permanece como está.",
      )
    )
      return false;
    setCampaignSession(null);
    setCampaignDirty(false);
    return true;
  };
  const finishCampaign = (locationId: string, brief: CampaignBrief) => {
    const existing = artworks.find(
      (art) => art.id === campaignSession?.artworkId,
    );
    if (existing) {
      updateArtworkDesign(existing.id, applyCampaignChanges(existing, brief));
      setActiveArtworkId(existing.id);
    } else {
      const location = locations.find((loc) => loc.id === locationId)!;
      createNewArtwork(
        locationId,
        brief.headline.trim(),
        buildCampaignDesign(brief, location),
      );
    }
    setCampaignSession(null);
    setCampaignDirty(false);
    setCurrentTab("editor");
  };

  const handleOpenExportModal = (art?: BannerArtwork) => {
    setExportModalArt(art || activeArtwork);
  };

  return (
    <div className="app-shell">
      {/* Top Main Navigation Header */}
      <Header
        isEditingCampaign={!!campaignSession}
        currentTab={currentTab}
        onSelectTab={(tab) => {
          if (leaveCampaign()) setCurrentTab(tab);
        }}
        onOpenExportModal={() => handleOpenExportModal()}
      />

      {/* Main Body View */}
      <main id="main-content" tabIndex={-1} className="main-content">
        {campaignSession && (
          <CampaignBuilder
            key={campaignSession.key}
            locationId={campaignSession.locationId}
            artwork={artworks.find(
              (art) => art.id === campaignSession.artworkId,
            )}
            onCancel={() => {
              leaveCampaign();
            }}
            onDirtyChange={setCampaignDirty}
            onFinish={finishCampaign}
          />
        )}
        {!campaignSession && currentTab === "editor" && activeArtwork && (
          <section className="editor-page" aria-label="Editor de banner">
            <div className="workspace-heading">
              <div>
                <p className="eyebrow">ESTÚDIO DE CRIAÇÃO</p>
                <h1>Seu próximo destaque começa aqui.</h1>
                <p>
                  Prepare a arte da sua loja e acompanhe cada detalhe antes de
                  imprimir.
                </p>
              </div>
              <div className="editor-heading-actions">
                <div className="editor-create-actions">
                  <button
                    className="primary-action"
                    onClick={() => openCampaign(activeArtwork.locationId)}
                  >
                    <Plus size={16} />
                    Nova campanha
                  </button>
                  {activeArtwork.design.campaign && (
                    <button
                      className="secondary-action"
                      onClick={() =>
                        openCampaign(activeArtwork.locationId, activeArtwork.id)
                      }
                    >
                      <ListPlus size={16} />
                      Editar ofertas
                    </button>
                  )}
                </div>
                <label className="artwork-selector">
                  <span>Arte em edição</span>
                  <select
                    value={activeArtwork.id}
                    onChange={(e) => {
                      setActiveArtworkId(e.target.value);
                    }}
                  >
                    {artworks.map((art) => (
                      <option key={art.id} value={art.id}>
                        {art.title}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>
            <div className="editor-workspace">
              {/* Visual Canvas Area with Free Drag & Drop */}
              <BannerCanvas artwork={activeArtwork} />

              {/* Sidebar Controls */}
              <BannerSidebar artwork={activeArtwork} />
            </div>
          </section>
        )}

        {!campaignSession && currentTab === "editor" && !activeArtwork && (
          <div className="no-artwork">
            <h1>Vamos criar sua primeira faixa?</h1>
            <p>
              Escolha o local e informe as ofertas. O modelo cuida da montagem.
            </p>
            <button className="primary-action" onClick={() => openCampaign()}>
              Nova campanha
            </button>
          </div>
        )}
        {!campaignSession && currentTab === "schedule" && (
          <ScheduleManager
            onOpenEditorForArt={handleOpenEditorForArt}
            onCreateNewArtForLocation={openCampaign}
            onOpenExportModal={handleOpenExportModal}
          />
        )}

        {!campaignSession && currentTab === "library" && (
          <ArtworkLibrary
            onOpenEditorForArt={handleOpenEditorForArt}
            onOpenExportModal={handleOpenExportModal}
            onCreateNewArt={() => openCampaign()}
          />
        )}

        {!campaignSession && currentTab === "calculator" && <PrintCalculator />}
      </main>

      {/* Export to Print Modal */}
      {exportModalArt && (
        <PrintExportModal
          artwork={exportModalArt}
          onClose={() => setExportModalArt(null)}
        />
      )}

      {/* Interactive Background Remover Modal */}
      {bgRemoverTarget && (
        <BackgroundRemoverModal
          imageUrl={bgRemoverTarget.url}
          imageName={bgRemoverTarget.name}
          onApply={applyBgRemoverResult}
          onClose={closeBgRemover}
        />
      )}
    </div>
  );
};

export default function App() {
  return (
    <BannerProvider>
      <MainApp />
    </BannerProvider>
  );
}
