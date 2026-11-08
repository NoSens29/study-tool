const WORDS = `
a al algo algún alguna algunas alguno algunos allá allí ambos ante antes aquel aquella aquellas aquello aquellos aquí así aun aún aunque
bajo bien cada casi como cómo con contra cual cuál cuales cuando cuándo cuanto cuyo
de del desde donde dónde dos durante e el él ella ellas ello ellos en entre era eran eras eres es esa esas ese eso esos esta está
estaba estaban estado estamos están estar este esto estos estoy fue fueron fui fuimos ha había habían hace hacen hacer hacia han hasta hay
he la las le les lo los más mas me mi mí mía mías mientras mío míos mis misma mismas mismo mismos mucha muchas mucho muchos muy
nada ni no nos nosotros nuestra nuestras nuestro nuestros nunca o os otra otras otro otros para pero poco por porque pues
que qué quien quién quienes se sea sean según ser será si sí sido siempre sin sino sobre sois somos son soy su sus suya suyas suyo suyos
tal también tampoco tan tanto te tenemos tener tengo ti tiene tienen todas todavía todo todos tras tu tú tus tuya tuyo
un una unas uno unos usted ustedes va vamos van varias varios vez vosotros voy vuestra vuestro y ya yo
puede pueden poder podría cada cual cuales cuyas debe deben debería entonces esto estas ese esas fin forma gran
parte partir pueda realiza realizar segundo sido tiempo tipo toda través ver vez
`
export const STOPWORDS_ES: ReadonlySet<string> = new Set(WORDS.split(/\s+/).filter(Boolean))
