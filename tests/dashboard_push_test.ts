import { assertEquals } from "jsr:@std/assert@1";
import { dashboardPushPayload } from "../extensions/models/lib/dashboard.ts";

Deno.test("dashboardPushPayload preserves an existing folder", () => {
  assertEquals(
    dashboardPushPayload(
      { id: 42, uid: "network", title: "Network" },
      { folderUid: "provisioned" },
    ),
    {
      dashboard: { id: null, uid: "network", title: "Network" },
      overwrite: true,
      folderUid: "provisioned",
    },
  );
});

Deno.test("dashboardPushPayload preserves the General folder", () => {
  assertEquals(
    dashboardPushPayload(
      { uid: "network", title: "Network" },
      { folderUid: "" },
    ),
    {
      dashboard: { id: null, uid: "network", title: "Network" },
      overwrite: true,
      folderUid: "",
    },
  );
});

Deno.test("dashboardPushPayload omits folderUid for a new dashboard", () => {
  assertEquals(
    dashboardPushPayload({ uid: "network", title: "Network" }),
    {
      dashboard: { id: null, uid: "network", title: "Network" },
      overwrite: true,
    },
  );
});
