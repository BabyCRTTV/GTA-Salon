const list=s=>s.split('|'), repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i))
const tones=list('ffe3d0|f8d0b5|efba99|e69e73|cf895b|ba744b|9d5e40|84452d|683925|532a21|41221e|341b19').map(x=>'#'+x)
const palette=Object.fromEntries('Espresso:341d1b|Dark brown:44251f|Chestnut:80402b|Copper:c45527|Honey:d99a4f|Champagne:f8dab4|Platinum:fff4df|Jet:17151b|Silver:b7bbc8|Red:ce2533|Green:149a63|Rose:f089a7|Lilac:b99be8|Peach:ffa783|Teal:098387|Blue:2152c6|Wine:731738|Pearl:fff8ee|Scarlet:ee3033|Orchid:b752ba|Gold:eeb84c|Lime:b2da40|Mint:85ddba|Navy:1b2547|Coral:ff624d|Blush:edbcbf|Olive:676831|Sky:79c7ee|Indigo:4638a7|Sand:cfaa86|Lemon:ffe263|Graphite:3d3b41|Cocoa:693f34|Ivory:fff3ce|Pine:104335|Fuchsia:e42078'.split('|').map(x=>{let [n,c]=x.split(':');return[n,'#'+c]}))
const dye=Object.fromEntries(Object.entries(palette).slice(0,18).map(([n,c])=>[n,[c]]))
for(let base of ['Dark brown','Jet','Chestnut','Honey','Platinum','Copper','Wine','Silver'])
for(let [i,type] of list('highlights|ends|money piece|balayage|ombré|split dye|peekaboo panels|ribbon lights|shadow roots').entries()){
 let tip=list('Red|Green|Green|Champagne|Rose|Lilac|Blue|Honey|Espresso')[i]
 if(tip===base)tip='Teal'
 dye[base+' with '+tip.toLowerCase()+' '+type]=[palette[base],palette[tip]]
}
const hair={
'For her':list('Long waves|Sleek bob|Blunt bob with straight bangs|Wavy bob • deep side part|Shoulder lob|High ponytail|Messy bun|Curly volume|Crown braids|Space buns|Butterfly cut|Mid-length wavy shag|Hollywood waves|Silk press|French twist|Braided pony|Waterfall braid|French bob|Bouncy blowout|Long curtain bangs|Ballet bun|Side fishtail|Long coils|Feathered layers|Braids|Bubble pony|Pin curls|Half-up bow|Mermaid waves|Low chignon'),
'For him':list('Side part|Skin fade|Taper fade|Textured crop|Crew cut|Quiff|Pompadour|Slicked back|Grown-out side part|Curtains|Bro flow|Surfer shag|Man bun|Long top swept back|Ivy League|French crop|Flat top|Burst fade|Caesar cut|Brushed up|Drop fade|Temple fade|High and tight|Spiky fringe|Low fade curls|Side swept crop|Disconnected quiff|Hard part|Short twists|Executive contour'),
'For everyone':list('Pixie cut|Mohawk|Buzz cut|Wolf cut|Modern mullet|Undercut|Locs|Top knot|Short afro|Cornrows|Box braids|Soft fringe|Shaved head|Faux hawk|Coiled bob|Wet waves|Asymmetric crop|Long straight center part')}
const outfits=Object.fromEntries(`City chic:blazer and fitted tank with cigarette pants/bomber jacket with tee and jeans
Beach wear:one-piece swimsuit and sarong/swim trunks and rash shirt
Tennis preppy:polo and pleated skirt/polo and tennis shorts
Ski chalet:fitted ski suit and scarf/padded ski jacket and salopettes with scarf
Masquerade vampire:brocade gown and cape/high collar suit and cape
Festive sweater:snowflake knit and skirt/snowflake knit and chinos
New Year sparkle:sequin mini dress/sequin tuxedo
Disco:halterneck jumpsuit/satin shirt and bell bottoms
Gothic Victorian:bustle gown/frock coat and waistcoat
Pinstripe mob boss:pinstripe pantsuit/pinstripe three-piece suit
Opera cape:evening gown with cape/tailcoat with cape
Space cadet:contoured flight suit/structured astronaut overalls
Gallery opening:velvet wrap dress/velvet dinner jacket and slacks
Bike club:moto jacket and jeans/moto jacket and cargo pants
Skater:boxy tee and skort/loose tee and long shorts
Rodeo:fringe jacket and skirt with hat/western shirt and jeans with hat
Garden picnic:gingham sundress and basket/gingham shirt and shorts with basket
Florist:linen blouse and culottes with apron/rolled shirt and chinos with apron
Coffee run:rib knit set/zip hoodie and joggers
Street racer:cropped racing jacket and pants/racing jacket and pants
Yacht club:sailor blouse and wide trousers/striped polo and chinos
Pool party:wrap swimsuit and coverup/swim shorts and cabana shirt
Black tie:satin column gown/classic tuxedo
Rainy day:belted trench and tights/trench coat and trousers
Autumn walk:cardigan and plaid skirt/cable knit and cords
Ballet class:leotard and wrap skirt/fitted tee and dance tights
Rock show:band tee and leather skirt/band tee and ripped denim
Punk:tartan skirt and mesh sleeve top/studded jacket and tartan pants
Prom:ball gown/satin lapel suit
Office hours:pencil skirt and blouse/dress shirt and suit
Old money:cashmere sweater dress/cashmere polo and pleated trousers
Denim day:denim romper/double denim set
Lounge:silk pajama set/piped pajamas
Coastal linen:linen maxi dress/linen shirt and trousers
Hiking:windbreaker and leggings/windbreaker and trail pants
Vintage diner:polka dot dress and apron/bowling shirt and apron
Boxing club:sport top and shorts/athletic vest over tee with shorts
Festival:crochet top and flares/printed camp shirt and shorts
Space western:metallic fringe dress and hat/metallic suit and hat
Noir detective:belted coat and fedora/trench and fedora
Royal court:embroidered court gown/embroidered tunic and breeches
Winter market:wool coat and scarf/pea coat and scarf
Motor mechanic:cinched coveralls/work coveralls
Yoga studio:stretch tank and leggings/training tank and joggers
Jazz lounge:beaded fringe dress/double breasted suit
Safari:shirt dress and hat/safari shirt and shorts with hat
Varsity:letter jacket and pleated skirt/letter jacket and jeans
Velvet midnight:emerald velvet dress/emerald velvet suit`.split('\n').map(s=>{let [k,v]=s.split(':');return[k,v.split('/')]}))
const motifs=list('crescent facing left|seven-point star|double-loop ribbon|three foaming waves|closed tulip with two leaves|thornless five-petal rose|coiled sleeping fox|crane in flight|faceted kite diamond|open compass pointing north|single lightning bolt|two interlocking hearts|paper plane pointing up|waxing moon over a dot|tiny palm with six fronds|spiral seashell|three alpine peaks|butterfly with four spotted wings|open folding fan|swallow banking left|hourglass half full|ringed planet|flame with two tongues|upright anchor|lotus of seven petals|script AMOR (A M O R)|script TIDE (T I D E)|script LUZ (L U Z)')
const ink=Object.fromEntries(['left inner forearm','right outer upper arm','left collarbone','right ankle'].flatMap((p,i)=>motifs.map(m=>[m+' · '+p,'one '+m+', '+['fine black outline','navy dotwork in a thin circle','crimson single line','black silhouette with gold dot below'][i]+', 4 cm wide on '+p])))
const piercings=['left nostril','right nostril','left helix','right helix','left lobe','right lobe','left tragus','right tragus','left eyebrow','right eyebrow'].flatMap(p=>['gold hoop','silver hoop','diamond stud','black stud'].map(t=>p+' '+t)).concat(['septum horseshoe','septum thin ring','lower lip central stud','navel curved barbell'])
const brows=list('Fine • high arch • crisp • ebony|Thick • straight • feathered • espresso|Medium • soft arch • blurred • taupe|Slim • angular • sharp • auburn|Bold • lifted • brushed • chestnut|Thin • rounded • tapered • charcoal|Full • low arch • fluffy • honey|Medium • flat • carved • raven|Fine • straight • soft • platinum|Dense • steep arch • defined • dark brown|Wide • rounded • diffused • ash|Pencil thin • peaked • crisp • black')
const scenes={}
for(let line of `Coast:Sunset salon|Coral beach|Marina docks|Lighthouse|Boardwalk|Yacht deck|Beach motel|Ocean drive|Lagoon|Surf shack|Tiki bar|Fishing pier
City:Skyline roof|Neon diner|Art deco hotel|Train platform|Parking deck|Downtown bridge|Record shop|Cinema lobby|Pool hall|Subway|Jazz lounge|Fashion district|Night market|Roller rink|Arcade|Rooftop pool|Repair garage|Penthouse|Airport|Dance club
Escape:Desert road|Canyon|Pine woods|Waterfall|Tea garden|Rose courtyard|Orchard|Mountain lake|Moon base|Observatory|Opera house|Castle gate|Glass chapel|Studio cyclorama|Paint loft|Library
Winter:Ice rink|Snow lodge|Frozen lake|Frosted forest|Ski lift|Aurora cabin
Spring:Cherry lane|Tulip fields|Greenhouse|Lilac park|Rain garden|Meadow picnic
Summer:Pool deck|Sunflower farm|Island cove|Palm court|Festival field|Lake jetty
Autumn:Maple avenue|Apple grove|Harvest fair|Pumpkin patch|Copper woods|Corn maze
Halloween:Haunted house|Foggy cemetery|Candle crypt|Bat tower|Witch cottage|Masked ball
Holiday:Tree plaza|Gift shop|Light tunnel|Gingerbread village|Fireplace|Midnight fireworks`.split('\n')){let [k,v]=line.split(':');scenes[k]=list(v)}
const poses=list('Relaxed stance|Crossed arms|Hand on hip|Both hands on hips|Hands behind back|Soft stride|Power walk|Over shoulder|Profile left|Profile right|Chin lifted|Looking down|One knee bent|Feet wide|Weight on left|Weight on right|Arms overhead|Finger to lips|Blowing a kiss|Small wave|Peace sign|Thumbs up|Hand on heart|Hands clasped|Arms open|Left hand in pocket|Both hands in pockets|Finger to temple|Hand at waist|Adjusting sleeve|Touching collar|Hand in hair|Covering smile|Shoulder forward|Back to camera|Half turn|Ballet stretch|Low squat|Kneeling|Seated upright|Seated legs crossed|Perched sideways|Leaning forward|Leaning back|Mid spin|Dance step|Tiptoes|Camera reach|Hands framing face|Palm up|Looking skyward|Arms behind head|Jogging|Jumping|Salute|Hands forming heart|Holding coffee|Reading book|Phone selfie|Holding bouquet')
const colors=Object.keys(palette)
const menus={
Character:{Model:['Woman','Man'],'Skin tone':tones,'Eye color':list('Hazel|Brown|Green|Ocean|Blue|Grey|Ice|Indigo|Sky blue'),'Face shape':list('Classic|Sculpted|Soft oval|Heart|Angular|Round')},
Hair:{Cut:hair,Color:Object.keys(dye)},
Makeup:{'Full face':list('Clean glow|Soft glam|Old Hollywood|Smoky velvet|No makeup makeup|Sun kissed|Editorial chrome|Peach monochrome|Runway gloss|Disco frost|Vamp|Rose romance|Bridal|Dark grunge|Graphic pop|Golden bronze'),Lips:colors,Eyeliner:list('Kitten wing|Black cat eye|Smudged kohl|Double flick|Chocolate pencil|White graphic|Blue wing|Gold line|Tightline|Floating crease|Fox eye|Puppy liner'),Blush:list('Rose|Peach|Copper|Coral|Blush|Lilac|Wine|Fuchsia'),Eyeshadow:colors,Brows:brows,Lashes:list('Natural|Wispy|Doll|Outer flare|Full volume|Spiky|Brown|Blue|Lower only|Lifted'),Foundation:list('Satin|Dewy|Matte|Radiant|Soft focus|Sheer|Velvet|Glass skin'),'Contour & highlight':list('Soft sculpt|Bronzed|Sharp cheekbones|Pearl sheen|Glass highlight|Rose gold|Cool shadow|Sunlit nose'),'Face extras':list('Freckles|Nose freckles|Golden freckles|Scattered moles light|Scattered moles regular|Scattered moles heavy|Beauty mark above left lip|Beauty mark right cheek|Tiny heart under left eye|Temple crystals|Glitter tears|Star at right temple')},
Nails:{Shape:list('Almond|Stiletto|Square|Coffin|Oval|Squoval|Round|Lipstick|Ballerina|Short natural'),Design:list('Gloss nude|Scarlet lacquer|Chrome|Matte jet|Pearl shimmer|French white tips|Reverse French|Daisy chain|Tortoiseshell|Tiger stripes|Zebra stripes|Checkerboard|Gold flakes|Silver stars|Cherry pairs|Clouds|Flames|Mini hearts|Moon phases|Butterflies|Geometric lines|Marble|Glitter fade|Cat eye|Rose buds|Dotted edges|Plaid|Cow spots|Snake print|Neon swirls|Ocean foam|Lace tips|Candy stripes|Sunset gradient|Crystal drops|Galaxy|Pearl dots|Ribbon bows|Snowflakes|Leopard')},
Outfit:{Theme:Object.keys(outfits),Main:colors,Second:colors,Accent:colors,Extras:['Include extras','No extras']},
Tattoos:{Ink:Object.keys(ink)},Piercings:{Placement:piercings},
Accessories:{Jewelry:list('Gold hoops|Silver hoops|Pearl studs|Diamond studs|Crystal drops|Chain earrings|Gold heart pendant|Silver moon pendant|Locket pendant|Cross pendant|Tennis necklace|Pearl necklace|Cuban chain|Velvet choker|Gold cuff|Silver bangle|Charm bracelet|Watch|Signet ring|Stacking rings|Anklet|Brooch'),Bags:list('Clutch|Baguette|Tote|Crossbody|Backpack|Satchel|Bucket|Belt bag|Straw bag|Duffel'),Eyewear:list('Aviators|Cat eye|Round specs|Rimless|Wayfarers|Tinted squares|Heart shades|Visor|Oversized sun|Wire frames'),Hats:list('Beret|Cap|Fedora|Cowboy|Bucket|Beanie|Sunhat|Crown|Top hat|Newsboy'),Footwear:list('Pumps|Stilettos|Loafers|High tops|Trainers|Ballet flats|Platforms|Combat boots|Cowboy boots|Oxfords|Sandals|Slides|Knee boots|Espadrilles'),'Hair pieces':list('Pearl pins|Claw clip|Velvet ribbon|Gold barrette|Rose|Orchid|Crystal comb|Scrunchie|Headband|Butterfly clips|Silk wrap|Tiara')},
Expression:{Mood:list('Soft smile|Mischievous smirk with sideways glance|Cool stare|Laughing|Wink|Raised brow|Sultry gaze|Pout|Surprised|Curious|Shy smile|Confident grin|Serene|Nostalgic|Dreamy|Eyes closed|Fierce|Determined|Amused|Thoughtful|Big grin|Deadpan|Playful|Kiss face|Distant gaze|Knowing smile|Skeptical|Hopeful|Bashful|Joyful')},
'Facial hair':{Beard:list('Clean-shaven|Light stubble|Heavy stubble|Short boxed beard|Full beard|Goatee|Van Dyke|Circle beard|Chin strap|Soul patch|Pencil mustache|Chevron mustache|Handlebar|Walrus|Anchor|Balbo|Ducktail|Garibaldi|Mutton chops|Short mustache and stubble')},
Scene:{Backdrop:scenes,Pose:poses,Framing:list('Waist-up|Full body|Close-up'),Lighting:list('Natural|Golden hour|Neon night|Candlelit|Moonlit|Stormy drama|Pastel dawn|Studio flash|Sunset haze|Blue hour'),Weather:list('None|Rain|Falling snow|Drifting petals|Fireflies|Falling leaves|Sea mist|Sparkles|Butterflies|Confetti|Fog|Sunbeams')},
Companions:{Animals:list('Tabby cat|Black cat|White kitten|Golden retriever dog|Corgi dog|Husky dog|Poodle dog|Dachshund dog|Hedgehog|Duckling|Rabbit|Parrot|Cockatiel|Owl|Ferret|Hamster|Tortoise|Gecko|Fox|Chinchilla|Guinea pig|Pigeon|Lamb|Mini pig|Raccoon|Fawn|Otter|Pony')}}
const limits={Eyeshadow:2,'Face extras':3,Design:2,Jewelry:4,'Hair pieces':3,Animals:2,Ink:112,Placement:44}
const briefs=list('A rooftop DJ wants lilac hair to catch the neon.|Give a tennis champion a pearl detail for the courts.|A night train passenger wants a secretive sideways glance.|Dress a jazz singer for a candlelit encore.|Create a copper bob for the first autumn rain.|Style a florist to match the spring tulips.|A street racer wants checkerboard nails and a scarlet jacket.|Give a moon-base pilot one silver accessory.|Try icy blues for a ski lodge reunion.|A lifeguard wants a sunny portrait with a dog.|Design a monochrome look for a gallery curator.|A dancer wants flowing layers for a mid-spin portrait.|Give a midnight vampire a velvet silhouette.|A baker wants candy stripes for the holidays.|Style a skater with green ends and a tiny hoop.|A writer wants a quiet library portrait with a cat.|Dress a rodeo star for the desert highway.|A surfer wants a sea-mist close-up.|Give an opera guest a sweeping cape.|A mechanic wants a glamorous garage portrait.|Try star nails and dark lips for an astronomy fan.|A detective wants a stormy profile in a trench.|Build a blush look for a cherry-blossom walk.|A drummer wants a mohawk in a record store.|Style a gardener with freckles and a duckling.|A sailor wants navy with gold trim on deck.|A film star wants pin curls outside the cinema.|Capture a winter-market shopper in falling snow.|Create a pinstripe look for the pool hall.|A disco regular wants chrome and a confident grin.|Try forest shades with a fox among the pines.|Give a morning jogger a pastel sunrise.|A diner owner wants coral against turquoise.|Capture a bookshop date in cozy knits.|A festival guest wants butterflies and bright braids.|Dress for the first fireworks of January.|A and B share a rooftop sunset in contrasting suits.|Pair a jazz singer with a pinstripe pianist.|Two skaters trade accent colors at the rink.|Style rival racers in red and green.|Give two beachgoers matching gold details.|A vampire and a royal meet at a masked ball.|Two hikers bring separate pets to a mountain lake.|Pair platinum hair with jet hair in the snow.|Best friends wear different decades to the disco.|Two pilots celebrate under a moonlit sky.|Match two opera looks using only the trim.|Style a cozy holiday portrait with a shared kitten.')
