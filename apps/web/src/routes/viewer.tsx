import { createFileRoute } from "@tanstack/react-router";
import { ModelViewer } from "../components/ModelViewer";

export const Route = createFileRoute("/viewer")({
  component: ViewerPage,
});

function ViewerPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-surface-900">3D Viewer</h1>
        <p className="mt-1 text-surface-500">
          Interactive 3D model viewer. Supports STL and glTF/GLB formats.
          Upload a model to a part to view it here.
        </p>
      </div>
      <ModelViewer className="h-[calc(100vh-220px)]" />
    </div>
  );
}
