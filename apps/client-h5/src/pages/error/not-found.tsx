import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

export default function NotFoundPage() {
  const { t } = useTranslation()

  return (
    <div className="mx-auto flex min-h-svh w-full flex-col bg-background text-foreground">
      <main className="flex-1 px-4 pb-16 pt-4">
        <Card className="text-center">
          <CardHeader className="space-y-3">
            <div className="flex justify-center">
            </div>
            <CardTitle className="text-xl font-semibold">
              {t('notfound.title')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Button asChild>
              <Link to="/">{t('notfound.back')}</Link>
            </Button>
          </CardContent>
        </Card>
      </main>
    </div >
  )
}
