/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { BannerProvider, useBanners } from './context/BannerContext';
import { Header } from './components/Header';
import { BannerCanvas } from './components/Editor/BannerCanvas';
import { BannerSidebar } from './components/Editor/BannerSidebar';
import { ScheduleManager } from './components/Schedule/ScheduleManager';
import { ArtworkLibrary } from './components/Library/ArtworkLibrary';
import { PrintCalculator } from './components/Calculator/PrintCalculator';
import { PrintExportModal } from './components/Export/PrintExportModal';
import { BackgroundRemoverModal } from './components/Editor/BackgroundRemoverModal';
import { BannerArtwork } from './types/banner';

const MainApp: React.FC = () => {
  const {
    activeArtwork,
    setActiveArtworkId,
    createNewArtwork,
    locations,
    bgRemoverTarget,
    closeBgRemover,
    applyBgRemoverResult,
  } = useBanners();

  const [currentTab, setCurrentTab] = useState<'editor' | 'schedule' | 'library' | 'calculator'>('editor');
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [selectedSection, setSelectedSection] = useState<'logo' | 'headline' | 'product' | 'background'>('product');
  const [exportModalArt, setExportModalArt] = useState<BannerArtwork | null>(null);

  const handleOpenEditorForArt = (artId: string) => {
    setActiveArtworkId(artId);
    setCurrentTab('editor');
  };

  const handleCreateNewArtForLocation = (locId: string) => {
    const newArt = createNewArtwork(locId);
    setActiveArtworkId(newArt.id);
    setCurrentTab('editor');
  };

  const handleOpenExportModal = (art?: BannerArtwork) => {
    setExportModalArt(art || activeArtwork);
  };

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-slate-950 font-sans text-slate-100">
      {/* Top Main Navigation Header */}
      <Header
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        onOpenExportModal={() => handleOpenExportModal()}
      />

      {/* Main Body View */}
      <main className="flex-1 flex overflow-hidden">
        {currentTab === 'editor' && activeArtwork && (
          <div className="flex-1 flex flex-col md:flex-row h-full overflow-hidden">
            {/* Visual Canvas Area with Free Drag & Drop */}
            <BannerCanvas artwork={activeArtwork} />

            {/* Sidebar Controls */}
            <BannerSidebar artwork={activeArtwork} />
          </div>
        )}

        {currentTab === 'schedule' && (
          <ScheduleManager
            onOpenEditorForArt={handleOpenEditorForArt}
            onCreateNewArtForLocation={handleCreateNewArtForLocation}
            onOpenExportModal={handleOpenExportModal}
          />
        )}

        {currentTab === 'library' && (
          <ArtworkLibrary
            onOpenEditorForArt={handleOpenEditorForArt}
            onOpenExportModal={handleOpenExportModal}
            onCreateNewArt={() => {
              const newArt = createNewArtwork('faixa-1');
              handleOpenEditorForArt(newArt.id);
            }}
          />
        )}

        {currentTab === 'calculator' && <PrintCalculator />}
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
