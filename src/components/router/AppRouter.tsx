// src/components/router/AppRouter.tsx
import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import MainLayout from '@app/components/layouts/main/MainLayout/MainLayout';
import RequireGMRoute from '@app/components/router/RequireGMRoute';
import { withLoading } from '@app/hocs/withLoading.hoc';
import { ROUTES } from '@app/constants/routes';

const PlayersPage = React.lazy(() => import('@app/pages/PlayersPage'));
const BestiaryPage = React.lazy(() => import('@app/pages/BestiaryPage'));
const CitiesPage = React.lazy(() => import('@app/pages/CitiesPage'));
const QuestsPage = React.lazy(() => import('@app/pages/QuestsPage'));
const MapPage = React.lazy(() => import('@app/pages/MapPage'));
const ServerErrorPage = React.lazy(() => import('@app/pages/ServerErrorPage'));
const Error403Page = React.lazy(() => import('@app/pages/Error403Page'));
const Error404Page = React.lazy(() => import('@app/pages/Error404Page'));
const LoresAdminPage = React.lazy(() => import('@app/pages/LoresAdminPage'));
const SessionsPage = React.lazy(() => import('@app/pages/SessionsPage'));
const TimelinePage = React.lazy(() => import('@app/pages/TimelinePage'));
const WikiPageComponent = React.lazy(() => import('@app/pages/WikiPage'));
const NPCsPageComponent = React.lazy(() => import('@app/pages/NPCsPage'));
const DiceRollerPageComponent = React.lazy(() => import('@app/pages/DiceRollerPage'));
const GmNotesPageComponent = React.lazy(() => import('@app/pages/gm/GmNotesPage'));
const GmImagesPageComponent = React.lazy(() => import('@app/pages/gm/GmImagesPage'));
const GmSheetsPageComponent = React.lazy(() => import('@app/pages/gm/GmSheetsPage'));
const CombatTrackerPageComponent = React.lazy(() => import('@app/pages/gm/combat/CombatTrackerPage'));
const BattleMapsPageComponent = React.lazy(() => import('@app/pages/gm/battle-maps/BattleMapsPage'));
const SharedBattleMapPageComponent = React.lazy(() => import('@app/pages/SharedBattleMapPage'));
const GeneratorsPageComponent = React.lazy(() => import('@app/pages/gm/generators/GeneratorsPage'));
const ProceduralBattleMapsPage = React.lazy(() => import('@app/pages/gm/battle-maps/ProceduralBattleMapsPage'));
const LibraryPageComponent = React.lazy(() => import('@app/pages/LibraryPage'));
const DungeonsPageComponent = React.lazy(() => import('@app/pages/DungeonsPage'));
const TagsPageComponent = React.lazy(() => import('@app/pages/TagsPage'));
const ItemsPageComponent = React.lazy(() => import('@app/pages/ItemsPage'));
const GmItemsPageComponent = React.lazy(() => import('@app/pages/gm/items/GmItemsPage'));
const Items = withLoading(ItemsPageComponent);
const GmItems = withLoading(GmItemsPageComponent);
const Library = withLoading(LibraryPageComponent);
const Dungeons = withLoading(DungeonsPageComponent);
const Tags = withLoading(TagsPageComponent);

// Página genérica “em construção” (cria esse arquivo, mostro abaixo)
const ComingSoonPage = React.lazy(() => import('@app/pages/ComingSoonPage'));

const Map = withLoading(MapPage);
const Players = withLoading(PlayersPage);
const Cities = withLoading(CitiesPage);
const Quests = withLoading(QuestsPage);
const ServerError = withLoading(ServerErrorPage);
const Error403 = withLoading(Error403Page);
const Error404 = withLoading(Error404Page);
const ComingSoon = withLoading(ComingSoonPage);
const Bestiary = withLoading(BestiaryPage);
const Lores = withLoading(LoresAdminPage);
const Sessions = withLoading(SessionsPage);
const Timeline = withLoading(TimelinePage);
const Wiki = withLoading(WikiPageComponent);
const Npcs = withLoading(NPCsPageComponent);
const DiceRoller = withLoading(DiceRollerPageComponent);
const GmNotes = withLoading(GmNotesPageComponent);
const GmImages = withLoading(GmImagesPageComponent);
const GmSheets = withLoading(GmSheetsPageComponent);
const CombatTracker = withLoading(CombatTrackerPageComponent);
const BattleMaps = withLoading(BattleMapsPageComponent);
const SharedBattleMap = withLoading(SharedBattleMapPageComponent);
const Generators = withLoading(GeneratorsPageComponent);
const ProceduralBattleMaps = withLoading(ProceduralBattleMapsPage);

export const AppRouter: React.FC = () => {
  const protectedLayout = <MainLayout />;

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={protectedLayout}>
          {/* Home simples: joga pra Players */}
          <Route index element={<Navigate to={ROUTES.PLAYERS} replace />} />

          <Route path={ROUTES.PLAYERS} element={<Players />} />
          <Route path={ROUTES.SHARED_BATTLE_MAP} element={<SharedBattleMap />} />
          <Route path={ROUTES.CITIES} element={<Cities />} />
          <Route path={ROUTES.QUESTS} element={<Quests />} />
          <Route path={ROUTES.WORLDS} element={<Map />} />
          <Route
            path={ROUTES.LORES}
            element={
              <RequireGMRoute>
                <Lores />
              </RequireGMRoute>
            }
          />

          {/* Backend já existe, UI ainda não: deixa WIP */}
          <Route path={ROUTES.NPCS} element={<Npcs />} />
          <Route path={ROUTES.MONSTERS} element={<Bestiary />} />
          <Route path={ROUTES.MAP_MARKERS} element={<ComingSoon title="Map Markers" />} />
          <Route path={ROUTES.SESSIONS} element={<Sessions />} />
          <Route path={ROUTES.TIMELINE} element={<Timeline />} />
          <Route path={ROUTES.WIKI} element={<Wiki />} />

          <Route path={ROUTES.LIBRARY} element={<Library />} />
          <Route path={ROUTES.DICE} element={<DiceRoller />} />
          <Route path={ROUTES.DUNGEONS} element={<Dungeons />} />
          <Route path={ROUTES.TAGS} element={<Tags />} />
          <Route path={ROUTES.ITEMS} element={<Items />} />
          <Route
            path={ROUTES.GM_ITEMS}
            element={
              <RequireGMRoute>
                <GmItems />
              </RequireGMRoute>
            }
          />
          <Route
            path={ROUTES.GM_NOTES}
            element={
              <RequireGMRoute>
                <GmNotes />
              </RequireGMRoute>
            }
          />
          <Route
            path={ROUTES.GM_IMAGES}
            element={
              <RequireGMRoute>
                <GmImages />
              </RequireGMRoute>
            }
          />
          <Route
            path={ROUTES.GM_SHEETS}
            element={
              <RequireGMRoute>
                <GmSheets />
              </RequireGMRoute>
            }
          />
          <Route
            path={ROUTES.GM_COMBAT}
            element={
              <RequireGMRoute>
                <CombatTracker />
              </RequireGMRoute>
            }
          />
          <Route
            path={ROUTES.GM_BATTLE_MAPS}
            element={
              <RequireGMRoute>
                <BattleMaps />
              </RequireGMRoute>
            }
          />
          <Route
            path={ROUTES.GM_PROCEDURAL_BATTLE_MAPS}
            element={
              <RequireGMRoute>
                <ProceduralBattleMaps />
              </RequireGMRoute>
            }
          />
          <Route
            path={ROUTES.GM_GENERATORS}
            element={
              <RequireGMRoute>
                <Generators />
              </RequireGMRoute>
            }
          />

          <Route path={ROUTES.FORBIDDEN} element={<Error403 />} />
          <Route path={ROUTES.SERVER_ERROR} element={<ServerError />} />

          {/* 404 */}
          <Route path="*" element={<Error404 />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
};
