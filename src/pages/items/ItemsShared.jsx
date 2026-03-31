import { Camera, ChevronRight, Clock3, LogOut, Menu } from "lucide-react";
import { Link } from "react-router-dom";

import { buildProtectedMediaUrl } from "../../api";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { Card, CardContent } from "../../components/ui/card";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "../../components/ui/sheet";
import {
  formatBytes,
  formatCapturedAt,
  getCameraPath,
  getCamerasPath,
} from "./itemHelpers";

export function HeaderMenu({ onLogout }) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          className="flex items-center gap-3 text-slate-950 transition-opacity hover:opacity-80"
          to={getCamerasPath()}
        >
          <span className="text-sm font-semibold uppercase tracking-[0.24em]">
            Home Surveillance
          </span>
        </Link>

        <Sheet>
          <SheetTrigger asChild>
            <Button
              aria-label="Open navigation"
              className="rounded-full border-slate-200 bg-white/80"
              size="icon"
              variant="outline"
            >
              <Menu className="size-5" />
            </Button>
          </SheetTrigger>

          <SheetContent className="border-l border-slate-200/80" side="right">
            <SheetHeader className="pr-8">
              <SheetTitle>Navigation</SheetTitle>
            </SheetHeader>

            <nav className="mt-2 flex flex-col gap-2">
              <SheetClose asChild>
                <Button asChild className="justify-start rounded-sm" variant="ghost">
                  <Link to={getCamerasPath()}>
                    <Camera className="size-4" />
                    Cameras
                  </Link>
                </Button>
              </SheetClose>

              <SheetClose asChild>
                <Button
                  className="justify-start rounded-sm"
                  onClick={onLogout}
                  variant="ghost"
                >
                  <LogOut className="size-4" />
                  Logout
                </Button>
              </SheetClose>
            </nav>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}

export function ItemsPageIntro({ description, title }) {
  return (
    <section className="space-y-3">
      <div className="space-y-3">
        <h1 className="text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl">
          {title}
        </h1>
        {description ? (
          <p className="max-w-2xl text-base leading-7 text-slate-600">
            {description}
          </p>
        ) : null}
      </div>
    </section>
  );
}

export function ItemsBreadcrumb({ cameraName, day }) {
  if (!cameraName) {
    return null;
  }

  return (
    <nav className="flex flex-wrap items-center gap-2 text-sm text-slate-500">
      <Link
        className="transition-colors hover:text-slate-950"
        to={getCamerasPath()}
      >
        Cameras
      </Link>
      <ChevronRight className="size-4" />
      {day ? (
        <Link
          className="transition-colors hover:text-slate-950"
          to={getCameraPath(cameraName)}
        >
          {cameraName}
        </Link>
      ) : (
        <span className="font-medium text-slate-950">{cameraName}</span>
      )}
      {day ? (
        <>
          <ChevronRight className="size-4" />
          <span className="font-medium text-slate-950">{day}</span>
        </>
      ) : null}
    </nav>
  );
}

export function StatusBlock({ description, title, tone = "default" }) {
  const toneClasses =
    tone === "error"
      ? "border-red-200 bg-red-50 text-red-700"
      : "border-slate-200/80 bg-white/75 text-slate-600";

  return (
    <Card className={toneClasses}>
      <CardContent className="space-y-2 p-6">
        <p className="text-base font-semibold">{title}</p>
        <p className="text-sm leading-6">{description}</p>
      </CardContent>
    </Card>
  );
}

export function MediaCard({ item, onOpen, token }) {
  const thumbnailSource = item.thumbnail_url ?? item.media_url;

  return (
    <button className="group text-left" onClick={onOpen} type="button">
      <Card className="overflow-hidden rounded-[26px] border-slate-200/80 bg-white transition-all group-hover:-translate-y-0.5 group-hover:border-slate-300 group-hover:shadow-lg group-hover:shadow-slate-200/60">
        <div className="relative aspect-[4/3] overflow-hidden bg-slate-950">
          {thumbnailSource ? (
            <img
              alt={item.name}
              className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
              src={buildProtectedMediaUrl(thumbnailSource, token)}
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm font-semibold uppercase tracking-[0.2em] text-white/80">
              {item.media_type}
            </div>
          )}

          <Badge
            className="absolute left-3 top-3 border-transparent bg-slate-950/70 text-white"
            variant="outline"
          >
            {item.media_type}
          </Badge>
        </div>

        <CardContent className="space-y-3 p-5">
          <div className="space-y-1.5">
            <p className="line-clamp-2 text-sm font-semibold leading-6 text-slate-950">
              {item.name}
            </p>
            <p className="flex items-center gap-2 text-sm text-slate-500">
              <Clock3 className="size-4" />
              {formatCapturedAt(item.captured_at)}
            </p>
          </div>

          <p className="text-sm font-medium text-slate-700">
            {formatBytes(item.size_bytes)}
          </p>
        </CardContent>
      </Card>
    </button>
  );
}
