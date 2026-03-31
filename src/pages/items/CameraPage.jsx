import { useEffect, useState } from "react";
import { LoaderCircle, Trash2 } from "lucide-react";
import { Link, useParams } from "react-router-dom";

import { deleteCameraDay, deleteCameraDays, loadCameraDays } from "../../api";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import {
  Card,
  CardContent,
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
import {
  ItemsBreadcrumb,
  ItemsPageIntro,
  StatusBlock,
} from "./ItemsShared";
import { formatBytes, getCameraDayPath } from "./itemHelpers";

function formatDayTitle(day) {
  const date = new Date(`${day}T00:00:00`);
  const d = date.getDate();
  const weekday = date.toLocaleDateString("en-GB", { weekday: "short" });
  const month = date.toLocaleDateString("en-GB", { month: "short" });
  const year = date.getFullYear();
  return `${weekday}, ${d} ${month} ${year}`;
}

export function CameraPage({ token }) {
  const { cameraName = "" } = useParams();
  const [days, setDays] = useState([]);
  const [selectedDays, setSelectedDays] = useState([]);
  const [daysToDelete, setDaysToDelete] = useState([]);
  const [isDeletingDays, setIsDeletingDays] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    setErrorMessage("");
    setIsLoading(true);
    setSelectedDays([]);
    setDaysToDelete([]);

    async function fetchDays() {
      try {
        const nextDays = await loadCameraDays(token, cameraName);
        if (isMounted) {
          setDays(nextDays);
        }
      } catch (error) {
        if (isMounted) {
          setErrorMessage(error.message);
          setDays([]);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    fetchDays();

    return () => {
      isMounted = false;
    };
  }, [cameraName, token]);

  const areAllDaysSelected = days.length > 0 && selectedDays.length === days.length;

  function handleToggleDaySelection(dayValue) {
    setSelectedDays((currentDays) =>
      currentDays.includes(dayValue)
        ? currentDays.filter((currentDay) => currentDay !== dayValue)
        : [...currentDays, dayValue],
    );
  }

  function handleToggleSelectAllDays() {
    setSelectedDays(areAllDaysSelected ? [] : days.map((entry) => entry.day));
  }

  async function handleConfirmDeleteDays() {
    if (daysToDelete.length === 0) {
      return;
    }

    const nextDaysToDelete = [...daysToDelete];

    setIsDeletingDays(true);
    setDaysToDelete([]);
    setErrorMessage("");

    try {
      if (nextDaysToDelete.length === 1) {
        await deleteCameraDay(token, cameraName, nextDaysToDelete[0]);
      } else {
        await deleteCameraDays(token, cameraName, nextDaysToDelete);
      }

      const deletedDays = new Set(nextDaysToDelete);
      setDays((currentDays) =>
        currentDays.filter((entry) => !deletedDays.has(entry.day)),
      );
      setSelectedDays((currentDays) =>
        currentDays.filter((dayValue) => !deletedDays.has(dayValue)),
      );
      setDaysToDelete([]);
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setIsDeletingDays(false);
    }
  }

  function renderContent() {
    if (isLoading) {
      return (
        <StatusBlock
          description="Reading the day folders for this camera."
          title="Loading folders..."
        />
      );
    }

    if (isDeletingDays) {
      return (
        <Card className="border-slate-200/80 bg-white/75">
          <CardContent className="flex items-center gap-3 p-6">
            <LoaderCircle className="size-5 animate-spin text-slate-600" />
            <div className="space-y-1">
              <p className="text-base font-semibold text-slate-950">
                Deleting folders...
              </p>
              <p className="text-sm leading-6 text-slate-600">
                Removing the selected day folders for this camera.
              </p>
            </div>
          </CardContent>
        </Card>
      );
    }

    if (errorMessage && days.length === 0) {
      return (
        <StatusBlock
          description={errorMessage}
          title="Unable to load folders"
          tone="error"
        />
      );
    }

    if (days.length === 0) {
      return (
        <StatusBlock
          description="This camera does not have any supported image or video files yet."
          title="No recordings yet"
        />
      );
    }

    return (
      <section className="space-y-6">
        {errorMessage ? (
          <StatusBlock
            description={errorMessage}
            title="Unable to delete folders"
            tone="error"
          />
        ) : null}

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <Badge className="rounded-full" variant="outline">
              {days.length} day{days.length === 1 ? "" : "s"}
            </Badge>
            <Badge className="rounded-full" variant="outline">
              {selectedDays.length} selected
            </Badge>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button
              className="rounded-2xl"
              onClick={handleToggleSelectAllDays}
              type="button"
              variant="outline"
            >
              {areAllDaysSelected ? "Clear selection" : "Select all"}
            </Button>
            <Button
              className="rounded-2xl"
              disabled={selectedDays.length === 0}
              onClick={() => setDaysToDelete(selectedDays)}
              type="button"
              variant="destructive"
            >
              Delete selected ({selectedDays.length})
            </Button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {days.map((entry) => {
            const isSelected = selectedDays.includes(entry.day);

            return (
              <div className="group relative text-left" key={entry.day}>
                <Link
                  className="block"
                  to={getCameraDayPath(cameraName, entry.day)}
                >
                  <Card className="h-full rounded-[28px] border-slate-200/80 bg-white transition-all group-hover:-translate-y-0.5 group-hover:border-slate-300 group-hover:shadow-lg group-hover:shadow-slate-200/60">
                    <CardHeader className="space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex-1 flex items-center gap-2">
                          <label className="flex size-10 cursor-pointer items-center justify-center bg-white/95" onClick={(e) => e.stopPropagation()}>
                            <input
                                checked={isSelected}
                                className="size-8 accent-slate-950"
                                onChange={() => handleToggleDaySelection(entry.day)}
                                type="checkbox"
                            />
                            <span className="sr-only">Select {entry.day}</span>
                          </label>
                          <CardTitle className="text-2xl tracking-tight">
                            {formatDayTitle(entry.day)}
                          </CardTitle>
                        </div>
                        <div className="flex">
                          <Button
                              aria-label={`Delete ${entry.day}`}
                              className="bg-white/95 text-red-700 shadow-sm hover:bg-red-50 hover:text-red-700"
                              onClick={(e) => { e.preventDefault(); setDaysToDelete([entry.day]); }}
                              size="icon"
                              type="button"
                              variant="ghost"
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3">
                        <span className="text-sm text-slate-500">Total files</span>
                        <span className="font-semibold text-slate-950">
                          {entry.media_count} file{entry.media_count === 1 ? "" : "s"}
                        </span>
                      </div>
                      <div className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3">
                        <span className="text-sm text-slate-500">Total size</span>
                        <span className="font-semibold text-slate-950">
                          {formatBytes(entry.total_size_bytes)}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  return (
    <>
      <ItemsPageIntro title={cameraName} />
      <ItemsBreadcrumb cameraName={cameraName} />
      {renderContent()}

      <Dialog
        open={daysToDelete.length > 0}
        onOpenChange={(open) => {
          if (!open && !isDeletingDays) {
            setDaysToDelete([]);
          }
        }}
      >
        {daysToDelete.length > 0 ? (
          <DialogContent className="max-w-md rounded-[28px] border-slate-200/80 bg-white">
            <DialogHeader className="space-y-3 text-left">
              <DialogTitle>
                {daysToDelete.length === 1
                  ? `Delete ${daysToDelete[0]} (${cameraName})?`
                  : `Delete ${daysToDelete.length} days (${cameraName})?`}
              </DialogTitle>
              <DialogDescription>
                This will permanently delete the selected day folders and every file
                inside them on the server. This action cannot be undone.
              </DialogDescription>
            </DialogHeader>

            <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
              <DialogClose asChild>
                <Button
                  className="rounded-2xl"
                  disabled={isDeletingDays}
                  variant="outline"
                >
                  Cancel
                </Button>
              </DialogClose>
              <Button
                className="rounded-2xl"
                disabled={isDeletingDays}
                onClick={handleConfirmDeleteDays}
                variant="destructive"
              >
                {isDeletingDays ? "Deleting..." : "Delete"}
              </Button>
            </div>
          </DialogContent>
        ) : null}
      </Dialog>
    </>
  );
}
