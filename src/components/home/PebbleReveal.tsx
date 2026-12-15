import { LivePhone } from '@/components/product/LivePhone'
import { Button } from '@/components/ui/Button'
import { IrisScroll } from '@/components/ui/iris-scroll'

function Scene() {
  return (
    <div aria-hidden="true" className="absolute inset-0 overflow-hidden bg-[radial-gradient(ellipse_60%_70%_at_72%_34%,rgb(158_211_193/0.34),transparent_70%),radial-gradient(ellipse_55%_60%_at_15%_85%,rgb(182_214_224/0.2),transparent_70%)]">
      <div className="absolute inset-x-0 top-[calc(3.25rem+2.5svh)] flex justify-center max-lg:[translate:0_calc((1-var(--open,0))*20svh)] lg:top-1/2 lg:[translate:calc(var(--open,0)*20vw)_-50%]">
        <LivePhone dark className="origin-top max-lg:scale-[min(0.95,calc(48svh/530px))] lg:origin-center lg:scale-[min(1.15,calc(80svh/530px))]" />
      </div>
    </div>
  )
}

/** The pebble in the line cracks open onto the patient's side of the story. */
export function PebbleReveal() {
  return (
    <IrisScroll text="Recovery happens between appointments." at={3} scene={<Scene />} sceneClassName="bg-sparrow-pine-deep" ground="#ffffff" length={1.4}>
      <div className="flex h-full flex-col justify-end bg-[linear-gradient(0deg,rgb(8_61_50/0.95),rgb(8_61_50/0.7)_32%,transparent_56%)] px-[6vw] pb-[7svh] text-white lg:justify-center lg:bg-none lg:pb-0">
        <div className="max-w-[30rem]">
          <h2 className="t-title text-white">Every rep at home, seen.</h2>
          <p className="t-lead mt-4 text-white/85">
            Pebble follows each rep through the phone camera. The results reach the physiotherapist before the next session.
          </p>
          <Button href="#how-it-works" variant="light" className="mt-7">
            See how it works
          </Button>
        </div>
      </div>
    </IrisScroll>
  )
}
