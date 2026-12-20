import {
  Camera,
  Film,
  Lightbulb,
  Music,
  PartyPopper,
  Tag,
  Wind,
} from 'lucide-react';
import { Button } from '../../../components/Button';
import { useLanguage } from '../../../hooks/useLanguage';
import { FacilityCard } from '../FacilityCard';
import { SectionHeading } from '../SectionHeading';

export function FacilitiesSection() {
  const { tr } = useLanguage();

  const homepageFacilities = [
    {
      id: 'ac-private-hall',
      title: tr('AC private hall', 'एसी खाजगी हॉल'),
      description: tr(
        'Climate-controlled private celebration hall ensuring complete comfort for you and your guests.',
        'तुमच्या आणि पाहुण्यांच्या संपूर्ण आरामासाठी वातानुकूलित खाजगी हॉल.'
      ),
      icon: Wind,
    },
    {
      id: 'balloon-decoration',
      title: tr('Balloon decoration', 'बलून सजावट'),
      description: tr(
        'Coordinated floor balloon styling tailored to birthdays, anniversaries, and romantic surprises.',
        'वाढदिवस, अ‍ॅनिव्हर्सरी आणि रोमँटिक सरप्राइजसाठी आकर्षक फुग्यांची सजावट.'
      ),
      icon: PartyPopper,
    },
    {
      id: 'private-mini-theatre',
      title: tr('Private mini theatre', 'खाजगी मिनी थिएटर'),
      description: tr(
        'Cozy big-screen private viewing experience for custom montages, messages, and movies.',
        'व्हिडिओ माँटाज, खास संदेश आणि चित्रपट पाहण्यासाठी मोठी स्क्रीन.'
      ),
      icon: Film,
    },
    {
      id: 'selfie-mirror',
      title: tr('Selfie mirror', 'सेल्फी मिरर'),
      description: tr(
        'Illuminated statement mirror crafted for effortless celebration portraits and reels.',
        'फोटो आणि रील्ससाठी आकर्षक लाइटिंगसह सेल्फी मिरर.'
      ),
      icon: Camera,
    },
    {
      id: 'ambient-lighting',
      title: tr('Ambient lighting', 'अ‍ॅम्बियंट लाइटिंग'),
      description: tr(
        'Warm, colorful mood lighting designed to transform the entire room atmosphere.',
        'संपूर्ण हॉलचे वातावरण खुलवणारी रंगीत व उबदार मूड लाइटिंग.'
      ),
      icon: Lightbulb,
    },
    {
      id: 'music-system',
      title: tr('Music system', 'म्युझिक सिस्टम'),
      description: tr(
        'Rich sound setup so your favorite celebration playlist sets the tone for the occasion.',
        'तुमच्या आवडत्या गाण्यांच्या प्लेलिस्टसाठी उत्तम साऊंड सिस्टम.'
      ),
      icon: Music,
    },
    {
      id: 'led-celebration-tags',
      title: tr('LED celebration tags', 'एलईडी सेलिब्रेशन टॅग्स'),
      description: tr(
        'Glowing LED birthday and anniversary tags to personalize your celebration backdrop.',
        'वाढदिवस आणि अ‍ॅनिव्हर्सरीसाठी चमकणारे एलईडी टॅग्स.'
      ),
      icon: Tag,
    },
  ];

  return (
    <section id="facilities" className="scroll-mt-24 py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow={tr('Venue Highlights', 'हॉलची वैशिष्ट्ये')}
          title={tr(
            'Everything Ready For Your Celebration',
            'तुमच्या सेलिब्रेशनसाठी सर्व काही सज्ज'
          )}
          subtitle={tr(
            'Step into a fully equipped private space crafted for comfort, entertainment, and unforgettable reveals.',
            'आराम, मनोरंजन आणि अविस्मरणीय सरप्राइजसाठी सुसज्ज खाजगी जागा.'
          )}
        />

        <div className="mt-12 flex flex-wrap justify-center gap-6">
          {homepageFacilities.map((facility) => (
            <FacilityCard
              key={facility.id}
              title={facility.title}
              description={facility.description}
              icon={facility.icon}
              className="w-full sm:w-[calc(50%-0.75rem)] lg:w-[calc(25%-1.125rem)]"
            />
          ))}
        </div>

        <div className="mt-10 text-center">
          <Button to="/facilities" variant="outline" size="md">
            {tr('Explore All Facilities', 'सर्व सुविधा पहा')}
          </Button>
        </div>
      </div>
    </section>
  );
}

export default FacilitiesSection;
