import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { clearCamera, loadCameras } from "../../api";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../components/ui/card";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog";
import { Trash2 } from "lucide-react";
import {
  ItemsPageIntro,
  StatusBlock,
} from "./ItemsShared";
import {
  formatBytes,
  formatDateRange,
  getCameraPath,
} from "./itemHelpers";

export function DashboardPage({ token }) {
  const [cameras, setCameras] = useState([]);
  const [cameraToClear, setCameraToClear] = useState(null);
  const [isClearingCamera, setIsClearingCamera] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    setErrorMessage("");
    setIsLoading(true);

    async function fetchCameras() {
      try {
        const nextCameras = await loadCameras(token);
        if (isMounted) {
          setCameras(nextCameras);
        }
      } catch (error) {
        if (isMounted) {
          setErrorMessage(error.message);
          setCameras([]);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    fetchCameras();

    return () => {
      isMounted = false;
    };
  }, [token]);

  async function handleConfirmClearCamera() {
    if (cameraToClear === null) {
      return;
    }

    setIsClearingCamera(true);
    setErrorMessage("");

    try {
      await clearCamera(token, cameraToClear.name);
      const nextCameras = await loadCameras(token);
      setCameras(nextCameras);
      setCameraToClear(null);
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setIsClearingCamera(false);
    }
  }

  function renderContent() {
    if (isLoading) {
      return (
        <StatusBlock
          description="Fetching the configured camera folders and their archive ranges."
          title="Loading cameras..."
        />
      );
    }

    if (errorMessage) {
      return (
        <StatusBlock
          description={errorMessage}
          title="Unable to load cameras"
          tone="error"
        />
      );
    }

    if (cameras.length === 0) {
      return (
        <StatusBlock
          description="No camera folders were found in the configured media root."
          title="Nothing to show yet"
        />
      );
    }

    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cameras.map((camera) => (
          <div className="group text-left" key={camera.name}>
            <Card className="h-full rounded-[28px] border-slate-200/80 bg-white transition-all group-hover:-translate-y-0.5 group-hover:border-slate-300 group-hover:shadow-lg group-hover:shadow-slate-200/60">
              <CardHeader className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <Link className="flex-1 text-left" to={getCameraPath(camera.name)}>
                    <CardTitle className="text-2xl tracking-tight">
                      {camera.name}
                    </CardTitle>
                  </Link>

                  <Button
                    aria-label={`Clear ${camera.name}`}
                    className="shrink-0 bg-white/95 text-red-700 hover:bg-red-50 hover:text-red-700"
                    onClick={() => setCameraToClear(camera)}
                    size="icon"
                    type="button"
                    variant="ghost"
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>

                <Link
                  className="flex w-full flex-wrap items-center justify-between gap-3 text-left"
                  to={getCameraPath(camera.name)}
                >
                  <CardDescription className="text-sm">
                    {formatDateRange(camera.oldest_day, camera.newest_day)}
                  </CardDescription>
                  <div className="flex flex-wrap justify-end gap-2">
                    <Badge className="rounded-full" variant="outline">
                      {camera.day_count} day{camera.day_count === 1 ? "" : "s"}
                    </Badge>
                    <Badge className="rounded-full" variant="outline">
                      {formatBytes(camera.total_size_bytes)}
                    </Badge>
                  </div>
                </Link>
              </CardHeader>
            </Card>
          </div>
        ))}
      </div>
    );
  }

  return (
    <>
      <ItemsPageIntro title="Cameras" />
      {renderContent()}

      <Dialog
        open={cameraToClear !== null}
        onOpenChange={(open) => {
          if (!open && !isClearingCamera) {
            setCameraToClear(null);
          }
        }}
      >
        {cameraToClear ? (
          <DialogContent className="max-w-md rounded-[28px] border-slate-200/80 bg-white">
            <DialogHeader className="space-y-3 text-left">
              <DialogTitle>Clear {cameraToClear.name}?</DialogTitle>
              <DialogDescription>
                This will permanently delete every file and folder inside this
                camera on the server. This action cannot be undone.
              </DialogDescription>
            </DialogHeader>

            <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
              <DialogClose asChild>
                <Button
                  className="rounded-2xl"
                  disabled={isClearingCamera}
                  variant="outline"
                >
                  Cancel
                </Button>
              </DialogClose>
              <Button
                className="rounded-2xl"
                disabled={isClearingCamera}
                onClick={handleConfirmClearCamera}
                variant="destructive"
              >
                {isClearingCamera ? "Clearing..." : "Clear"}
              </Button>
            </div>
          </DialogContent>
        ) : null}
      </Dialog>
    </>
  );
}
