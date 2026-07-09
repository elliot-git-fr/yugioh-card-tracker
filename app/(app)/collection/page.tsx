import { CollectionView } from "@/components/collection/collection-view";

export default function CollectionPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Collection</h1>
        <p className="text-sm text-muted-foreground">Toutes vos cartes Yu-Gi-Oh!</p>
      </div>
      <CollectionView />
    </div>
  );
}
