'use client'

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { deleteAlert } from "@/lib/actions/alert.actions";

const DeleteAlertButton = ({ id, name }: { id: string; name: string }) => {
    const router = useRouter();
    const [isPending, startTransition] = useTransition();

    const remove = () =>
        startTransition(async () => {
            const result = await deleteAlert(id);
            if (!result.success) {
                toast.error(result.error);
                return;
            }
            toast.success("Alert deleted");
            router.refresh();
        });

    return (
        <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={remove}
            disabled={isPending}
            aria-label={`Delete alert ${name}`}
            className="alert-delete-btn"
        >
            {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
        </Button>
    );
};

export default DeleteAlertButton;
