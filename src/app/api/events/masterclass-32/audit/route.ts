import { MASTERCLASS_32 } from "@/lib/masterclass-32";
import { handleMasterclassAudit } from "@/lib/masterclass-audit-handler";

/** 第32回の公開当初のURL（このURLで開いたままのページから送られてくる分を受ける） */
export function POST(request: Request) {
  return handleMasterclassAudit(request, MASTERCLASS_32);
}
