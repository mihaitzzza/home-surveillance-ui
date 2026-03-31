import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";

import {
  buildProtectedMediaUrl,
  deleteCameraMediaFile,
  deleteCameraMediaFiles,
  loadCameraMedia,
} from "../../api";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog";
import {
  ItemsBreadcrumb,
  ItemsPageIntro,
  MediaCard,
  StatusBlock,
} from "./ItemsShared";
import { formatCapturedAt, getCameraPath } from "./itemHelpers";

export function DayPage({ token }) {
  const mediaPageSize = 4;
  const navigate = useNavigate();
  const { cameraName = "", day = "" } = useParams();
  const [mediaItems, setMediaItems] = useState([]);
  const [hasMoreMedia, setHasMoreMedia] = useState(false);
  const [isLoadingMoreMedia, setIsLoadingMoreMedia] = useState(false);
  const [totalMediaCount, setTotalMediaCount] = useState(0);
  const [viewerState, setViewerState] = useState(null);
  const [selectedVideoNames, setSelectedVideoNames] = useState([]);
  const [videoNamesToDelete, setVideoNamesToDelete] = useState([]);
  const [isDeletingVideos, setIsDeletingVideos] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  const imageItems = mediaItems.filter((item) => item.media_type === "image");
  const videoItems = mediaItems.filter((item) => item.media_type === "video");
  const activeImage =
    viewerState?.type === "image"
      ? imageItems[viewerState.index] ?? null
      : null;
  const activeVideo = viewerState?.type === "video" ? viewerState.item : null;

  useEffect(() => {
    let isMounted = true;

    setErrorMessage("");
    setIsLoading(true);
    setViewerState(null);
    setSelectedVideoNames([]);
    setVideoNamesToDelete([]);

    async function fetchMedia() {
      try {
        const nextMediaPage = await loadCameraMedia(token, cameraName, day, {
          limit: mediaPageSize,
          mediaType: "video",
          offset: 0,
        });

        if (isMounted) {
          setMediaItems(nextMediaPage.items);
          setHasMoreMedia(nextMediaPage.has_more);
          setTotalMediaCount(nextMediaPage.total_count);
        }
      } catch (error) {
        if (isMounted) {
          setErrorMessage(error.message);
          setMediaItems([]);
          setHasMoreMedia(false);
          setTotalMediaCount(0);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
          setIsLoadingMoreMedia(false);
        }
      }
    }

    fetchMedia();

    return () => {
      isMounted = false;
    };
  }, [cameraName, day, mediaPageSize, token]);

  function handleOpenVideo(item) {
    setViewerState({ type: "video", item });
  }

  function handleToggleVideoSelection(filename) {
    setSelectedVideoNames((currentNames) =>
      currentNames.includes(filename)
        ? currentNames.filter((currentName) => currentName !== filename)
        : [...currentNames, filename],
    );
  }

  const areAllLoadedVideosSelected =
    videoItems.length > 0 && selectedVideoNames.length === videoItems.length;

  function handleToggleSelectLoadedVideos() {
    setSelectedVideoNames(
      areAllLoadedVideosSelected ? [] : videoItems.map((item) => item.name),
    );
  }

  async function handleLoadMoreMedia() {
    setIsLoadingMoreMedia(true);
    setErrorMessage("");

    try {
      const nextMediaPage = await loadCameraMedia(token, cameraName, day, {
        limit: mediaPageSize,
        mediaType: "video",
        offset: mediaItems.length,
      });

      setMediaItems((currentItems) => [...currentItems, ...nextMediaPage.items]);
      setHasMoreMedia(nextMediaPage.has_more);
      setTotalMediaCount(nextMediaPage.total_count);
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setIsLoadingMoreMedia(false);
    }
  }

  function handleCloseViewer() {
    setViewerState(null);
  }

  async function handleConfirmDeleteVideos() {
    if (videoNamesToDelete.length === 0) {
      return;
    }

    setIsDeletingVideos(true);
    setErrorMessage("");

    try {
      if (videoNamesToDelete.length === 1) {
        await deleteCameraMediaFile(token, cameraName, day, videoNamesToDelete[0]);
      } else {
        await deleteCameraMediaFiles(token, cameraName, day, videoNamesToDelete);
      }

      const deletedNames = new Set(videoNamesToDelete);
      const nextMediaItems = mediaItems.filter(
        (item) => !deletedNames.has(item.name),
      );
      const nextTotalMediaCount = Math.max(
        totalMediaCount - deletedNames.size,
        0,
      );

      setMediaItems(nextMediaItems);
      setSelectedVideoNames((currentNames) =>
        currentNames.filter((currentName) => !deletedNames.has(currentName)),
      );
      setVideoNamesToDelete([]);
      setTotalMediaCount(nextTotalMediaCount);
      setHasMoreMedia(nextMediaItems.length < nextTotalMediaCount);
      setViewerState((currentState) => {
        if (
          currentState?.type === "video" &&
          deletedNames.has(currentState.item.name)
        ) {
          return null;
        }

        return currentState;
      });

      if (nextTotalMediaCount === 0) {
        navigate(getCameraPath(cameraName), { replace: true });
      }
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setIsDeletingVideos(false);
    }
  }

  function handleShowPreviousImage() {
    setViewerState((currentState) => {
      if (currentState?.type !== "image" || currentState.index <= 0) {
        return currentState;
      }

      return { type: "image", index: currentState.index - 1 };
    });
  }

  function handleShowNextImage() {
    setViewerState((currentState) => {
      if (
        currentState?.type !== "image" ||
        currentState.index >= imageItems.length - 1
      ) {
        return currentState;
      }

      return { type: "image", index: currentState.index + 1 };
    });
  }

  function renderContent() {
    if (isLoading) {
      return (
        <StatusBlock
          description="Fetching the latest recordings for this day."
          title="Loading videos..."
        />
      );
    }

    if (errorMessage && videoItems.length === 0 && totalMediaCount === 0) {
      return (
        <StatusBlock
          description={errorMessage}
          title="Unable to load videos"
          tone="error"
        />
      );
    }

    return (
      <section className="space-y-6">
        {errorMessage ? (
          <StatusBlock
            description={errorMessage}
            title="Unable to delete videos"
            tone="error"
          />
        ) : null}

        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <h2 className="text-2xl font-semibold tracking-tight text-slate-950">
              Videos
            </h2>
            <div className="flex flex-wrap items-center gap-3">
              <Badge className="rounded-full" variant="outline">
                {totalMediaCount === 0
                  ? "0 videos"
                  : `${videoItems.length} of ${totalMediaCount} videos`}
              </Badge>
              <Badge className="rounded-full" variant="outline">
                {selectedVideoNames.length} selected
              </Badge>
            </div>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button
              className="rounded-2xl"
              onClick={handleToggleSelectLoadedVideos}
              type="button"
              variant="outline"
            >
              {areAllLoadedVideosSelected ? "Clear selection" : "Select loaded"}
            </Button>
            <Button
              className="rounded-2xl"
              disabled={selectedVideoNames.length === 0}
              onClick={() => setVideoNamesToDelete(selectedVideoNames)}
              type="button"
              variant="destructive"
            >
              Delete selected ({selectedVideoNames.length})
            </Button>
          </div>
        </div>

        {videoItems.length === 0 ? (
          <StatusBlock
            description="No videos were found for this day."
            title="No clips available"
          />
        ) : (
          <>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              {videoItems.map((item) => (
                <div className="relative" key={item.name}>
                  <MediaCard
                    item={item}
                    onOpen={() => handleOpenVideo(item)}
                    token={token}
                  />
                  <div className="absolute right-3 top-3 z-10 flex items-center gap-2">
                    <label className="flex size-10 cursor-pointer items-center justify-center rounded-full bg-white/95 shadow-sm">
                      <input
                        checked={selectedVideoNames.includes(item.name)}
                        className="size-4 accent-slate-950"
                        onChange={() => handleToggleVideoSelection(item.name)}
                        type="checkbox"
                      />
                      <span className="sr-only">Select {item.name}</span>
                    </label>
                    <Button
                      aria-label={`Delete ${item.name}`}
                      className="bg-white/95 text-red-700 shadow-sm hover:bg-red-50 hover:text-red-700"
                      onClick={() => setVideoNamesToDelete([item.name])}
                      size="icon"
                      type="button"
                      variant="ghost"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-slate-600">
                Loaded {videoItems.length} of {totalMediaCount} videos.
              </p>
              {hasMoreMedia ? (
                <Button
                  className="rounded-2xl"
                  disabled={isLoadingMoreMedia}
                  onClick={handleLoadMoreMedia}
                  type="button"
                >
                  {isLoadingMoreMedia ? "Loading..." : "Load more"}
                </Button>
              ) : (
                <Badge className="rounded-full" variant="secondary">
                  All videos loaded
                </Badge>
              )}
            </div>
          </>
        )}
      </section>
    );
  }

  return (
    <>
      <ItemsPageIntro
        title={day}
      />
      <ItemsBreadcrumb cameraName={cameraName} day={day} />
      {renderContent()}

      <Dialog open={Boolean(activeImage)} onOpenChange={(open) => !open && handleCloseViewer()}>
        {activeImage ? (
          <DialogContent className="max-h-[calc(100vh-2rem)] overflow-y-auto border-0 bg-slate-950 p-0 text-white sm:max-w-5xl">
            <div className="flex flex-col gap-4 border-b border-white/10 p-6 sm:flex-row sm:items-start sm:justify-between">
              <DialogHeader className="space-y-2 text-left">
                <DialogTitle className="text-white">{activeImage.name}</DialogTitle>
                <DialogDescription className="text-slate-300">
                  {formatCapturedAt(activeImage.captured_at)}
                </DialogDescription>
              </DialogHeader>
              <Button
                className="rounded-full bg-white/10 text-white hover:bg-white/20"
                onClick={handleCloseViewer}
                variant="ghost"
              >
                Close
              </Button>
            </div>

            <div className="space-y-6 p-4 sm:p-6">
              <img
                alt={activeImage.name}
                className="max-h-[70vh] w-full rounded-3xl bg-black object-contain"
                src={buildProtectedMediaUrl(activeImage.media_url, token)}
              />

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <Badge className="rounded-full border-white/15 bg-white/10 text-white" variant="outline">
                  {viewerState.index + 1} / {imageItems.length}
                </Badge>
                <div className="flex gap-3">
                  <Button
                    className="rounded-full bg-white/10 text-white hover:bg-white/20"
                    disabled={viewerState.index === 0}
                    onClick={handleShowPreviousImage}
                    variant="ghost"
                  >
                    Previous
                  </Button>
                  <Button
                    className="rounded-full bg-white/10 text-white hover:bg-white/20"
                    disabled={viewerState.index >= imageItems.length - 1}
                    onClick={handleShowNextImage}
                    variant="ghost"
                  >
                    Next
                  </Button>
                </div>
              </div>
            </div>
          </DialogContent>
        ) : null}
      </Dialog>

      <Dialog open={Boolean(activeVideo)} onOpenChange={(open) => !open && handleCloseViewer()}>
        {activeVideo ? (
          <DialogContent className="max-h-[calc(100vh-2rem)] overflow-y-auto border-0 bg-slate-950 p-0 text-white sm:max-w-5xl">
            <div className="flex flex-col gap-4 border-b border-white/10 p-6 sm:flex-row sm:items-start sm:justify-between">
              <DialogHeader className="space-y-2 text-left">
                <DialogTitle className="text-white">{activeVideo.name}</DialogTitle>
                <DialogDescription className="text-slate-300">
                  {formatCapturedAt(activeVideo.captured_at)}
                </DialogDescription>
              </DialogHeader>
              <Button
                className="rounded-full bg-white/10 text-white hover:bg-white/20"
                onClick={handleCloseViewer}
                variant="ghost"
              >
                Close
              </Button>
            </div>

            <div className="space-y-6 p-4 sm:p-6">
              <video
                className="max-h-[72vh] w-full rounded-3xl bg-black"
                controls
                src={buildProtectedMediaUrl(activeVideo.media_url, token)}
              />
            </div>
          </DialogContent>
        ) : null}
      </Dialog>

      <Dialog
        open={videoNamesToDelete.length > 0}
        onOpenChange={(open) => {
          if (!open && !isDeletingVideos) {
            setVideoNamesToDelete([]);
          }
        }}
      >
        {videoNamesToDelete.length > 0 ? (
          <DialogContent className="max-w-md rounded-[28px] border-slate-200/80 bg-white">
            <DialogHeader className="space-y-3 text-left">
              <DialogTitle>
                {videoNamesToDelete.length === 1
                  ? `Delete ${videoNamesToDelete[0]}?`
                  : `Delete ${videoNamesToDelete.length} videos?`}
              </DialogTitle>
              <DialogDescription>
                This will permanently delete the selected video files from the
                server. Matching preview images will also be removed when present.
                This action cannot be undone.
              </DialogDescription>
            </DialogHeader>

            <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
              <DialogClose asChild>
                <Button
                  className="rounded-2xl"
                  disabled={isDeletingVideos}
                  variant="outline"
                >
                  Cancel
                </Button>
              </DialogClose>
              <Button
                className="rounded-2xl"
                disabled={isDeletingVideos}
                onClick={handleConfirmDeleteVideos}
                variant="destructive"
              >
                {isDeletingVideos ? "Deleting..." : "Delete"}
              </Button>
            </div>
          </DialogContent>
        ) : null}
      </Dialog>
    </>
  );
}
