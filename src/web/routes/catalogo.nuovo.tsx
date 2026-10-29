import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { z } from 'zod'
import { ProductForm } from '@/web/components/ProductForm'
import { useSaveProduct } from '@/web/lib/products'

export const Route = createFileRoute('/catalogo/nuovo')({
  validateSearch: z.object({ barcode: z.string().optional() }),
  component: NewProduct,
})

function NewProduct() {
  const { barcode } = Route.useSearch()
  const navigate = useNavigate()
  const save = useSaveProduct()

  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-bold">Nuovo prodotto</h1>
      <ProductForm
        initial={{ barcode }}
        submitting={save.isPending}
        error={save.error?.message}
        onSubmit={(input) =>
          save.mutate(input, { onSuccess: (p) => navigate({ to: '/catalogo/$id', params: { id: String(p.id) } }) })
        }
      />
    </section>
  )
}
