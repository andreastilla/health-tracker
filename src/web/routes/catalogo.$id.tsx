import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { ProductForm } from '@/web/components/ProductForm'
import { Button, Loading } from '@/web/components/ui'
import { useDeleteProduct, useProduct, useSaveProduct } from '@/web/lib/products'
import { ask } from '@/web/components/Confirm'

export const Route = createFileRoute('/catalogo/$id')({ component: ProductDetail })

function ProductDetail() {
  const id = Number(Route.useParams().id)
  const navigate = useNavigate()
  const { data, isLoading, error } = useProduct(id)
  const save = useSaveProduct(id)
  const remove = useDeleteProduct()

  if (isLoading) return <Loading />
  if (error || !data) return <p className="text-sm text-red-600">Prodotto non trovato.</p>

  return (
    <section className="space-y-4">
      <Link to="/catalogo" className="text-sm text-neutral-500">
        ← Catalogo
      </Link>
      <h1>{data.name}</h1>
      {save.isSuccess && <p className="text-sm text-accent-700">Salvato.</p>}
      <ProductForm
        key={data.updatedAt}
        initial={data}
        submitting={save.isPending}
        error={save.error?.message}
        onSubmit={(input) => save.mutate(input)}
      />
      <Button
        variant="danger"
        className="w-full"
        disabled={remove.isPending}
        onClick={() => {
          ask(`Eliminare "${data.name}"?`).then((ok) => void (ok && remove.mutateAsync(id).then(() => navigate({ to: '/catalogo', replace: true }))))
        }}
      >
        Elimina
      </Button>
    </section>
  )
}
