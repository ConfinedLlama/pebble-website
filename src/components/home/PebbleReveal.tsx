import { FitPhone } from '@/components/product/FitPhone'
import { Button } from '@/components/ui/Button'
import { IrisScroll } from '@/components/ui/iris-scroll'

/** The pebble in the line cracks open onto the patient's side of the story. */
export function PebbleReveal() {
  return (
    <IrisScroll
      text="Recovery happens between appointments."
      at={3}
      length={1.4}
      shift={0.2}
      sceneClassName="bg-sparrow-pine-deep bg-[radial-gradient(ellipse_90%_50%_at_50%_34%,rgb(158_211_193/0.34),transparent_70%)] lg:bg-[radial-gradient(ellipse_60%_70%_at_72%_34%,rgb(158_211_193/0.34),transparent_70%),radial-gradient(ellipse_55%_60%_at_15%_85%,rgb(182_214_224/0.2),transparent_70%)]"
      // On phones the phone fills the space between the navigation bar and the words, whatever the height.
      inside={(open) => (
        <FitPhone
          dark
          playing={open}
          max={1.15}
          className="absolute inset-x-0 top-[calc(3.25rem+0.75rem)] bottom-[13.25rem] lg:inset-y-[10svh] short:top-[3.75rem] short:bottom-3 short:left-1/2"
        />
      )}
    >
      <div className="flex h-full flex-col justify-end px-5 pb-8 text-white sm:px-8 lg:justify-center lg:px-[6vw] lg:pb-0 short:w-1/2 short:justify-center short:pt-13 short:pb-0">
        <div className="max-w-[30rem]">
          <h2 className="t-title text-white">Every rep at home, seen.</h2>
          <p className="t-lead mt-3 text-white/85 lg:mt-4">
            Pebble follows each rep through the phone camera.<span className="max-lg:hidden"> The results reach the physiotherapist before the next session.</span>
          </p>
          <Button href="#how-it-works" variant="light" className="mt-7 max-lg:hidden">
            See how it works
          </Button>
        </div>
      </div>
    </IrisScroll>
  )
}
