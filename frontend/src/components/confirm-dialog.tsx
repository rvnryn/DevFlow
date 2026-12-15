"use client";

import * as React from "react";
import { AlertDialog } from "@base-ui/react/alert-dialog";

import { buttonVariants } from "@/components/ui/button";

type ConfirmOptions = {
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
};

type ConfirmRequest = ConfirmOptions & {
  resolve: (confirmed: boolean) => void;
};

export function useConfirm() {
  const [request, setRequest] = React.useState<ConfirmRequest | null>(null);
  const requestRef = React.useRef<ConfirmRequest | null>(null);
  const decisionRef = React.useRef<boolean | null>(null);

  const confirm = React.useCallback((options: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      const nextRequest = { ...options, resolve };
      decisionRef.current = null;
      requestRef.current = nextRequest;
      setRequest(nextRequest);
    });
  }, []);

  const handleOpenChange = React.useCallback(
    (open: boolean) => {
      if (open || !request) return;
      request.resolve(decisionRef.current === true);
      decisionRef.current = null;
      requestRef.current = null;
      setRequest(null);
    },
    [request]
  );

  React.useLayoutEffect(() => {
    return () => {
      const current = requestRef.current;
      if (!current) return;
      current.resolve(false);
      requestRef.current = null;
      setRequest(null);
    };
  }, []);

  const confirmDialog = (
    <AlertDialog.Root open={request !== null} onOpenChange={handleOpenChange}>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm transition-opacity data-[starting-style]:opacity-0 data-[ending-style]:opacity-0" />
        <AlertDialog.Popup className="fixed left-1/2 top-1/2 z-50 w-[min(28rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 rounded-xl border border-border bg-card p-5 text-card-foreground transition-[opacity,transform] duration-150 data-[starting-style]:scale-95 data-[starting-style]:opacity-0 data-[ending-style]:scale-95 data-[ending-style]:opacity-0">
          <div className="space-y-1.5">
            <AlertDialog.Title className="text-base font-semibold text-foreground">
              {request?.title}
            </AlertDialog.Title>
            <AlertDialog.Description className="text-sm text-muted-foreground">
              {request?.description}
            </AlertDialog.Description>
          </div>
          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <AlertDialog.Close className={buttonVariants({ variant: "outline", size: "sm" })}>
              {request?.cancelLabel ?? "Cancel"}
            </AlertDialog.Close>
            <AlertDialog.Close
              className={buttonVariants({
                variant: request?.destructive ? "destructive" : "default",
                size: "sm",
              })}
              onClick={() => {
                decisionRef.current = true;
              }}
            >
              {request?.confirmLabel ?? "Confirm"}
            </AlertDialog.Close>
          </div>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );

  return { confirm, confirmDialog };
}
