// Brand book: name | words that mean the brand | sites it really uses | where to sign in.
// "sites" are registrable domains the brand runs. Add regional ones freely: a missing one is a false alarm.
const RAW = `
Instagram|instagram|instagram.com,cdninstagram.com,ig.me|https://www.instagram.com/
Facebook|facebook,meta for business,meta business,fb messenger|facebook.com,fb.com,meta.com,fbcdn.net,messenger.com,fb.me,fbsbx.com,workplace.com,metamail.com|https://www.facebook.com/
Meta|meta|meta.com,facebook.com,fb.com,instagram.com,whatsapp.com,oculus.com,threads.net,threads.com,meta.ai|https://www.meta.com/
WhatsApp|whatsapp,whats app|whatsapp.com,whatsapp.net,wa.me,facebook.com|https://web.whatsapp.com/
Threads|threads|threads.net,threads.com,instagram.com|https://www.threads.com/
TikTok|tiktok,tik tok|tiktok.com,tiktokv.com,bytedance.com,tiktokshop.com|https://www.tiktok.com/login
X|twitter|x.com,twitter.com,t.co,twimg.com|https://x.com/login
Snapchat|snapchat|snapchat.com,snap.com|https://accounts.snapchat.com/
LinkedIn|linkedin|linkedin.com,licdn.com,lnkd.in|https://www.linkedin.com/login
Discord|discord,discord nitro|discord.com,discord.gg,discordapp.com,discord.gift|https://discord.com/login
Telegram|telegram|telegram.org,t.me,telegram.me,telegram.dog|https://web.telegram.org/
Reddit|reddit|reddit.com,redd.it,redditstatic.com|https://www.reddit.com/login
Pinterest|pinterest|pinterest.com,pin.it,pinimg.com,pinterest.co.uk,pinterest.de,pinterest.fr,pinterest.es,pinterest.it,pinterest.ca,pinterest.jp|https://www.pinterest.com/login/
VK|vkontakte,вконтакте|vk.com,vk.ru,vk.me|https://vk.com/
LINE|line login,line account|line.me,line-scdn.net|https://line.me/
Google|google,gmail,google drive,google docs,google account,youtube,g suite|google.com,gmail.com,youtube.com,googleusercontent.com,gstatic.com,goo.gl,withgoogle.com,google.dev,android.com,chrome.com,blogger.com,google.org,g.co|https://accounts.google.com/
YouTube|youtube|youtube.com,google.com,youtu.be,ytimg.com|https://www.youtube.com/
Microsoft|microsoft,office 365,office365,outlook,onedrive,microsoft 365,sharepoint,hotmail,microsoft teams,windows live,azure active directory,xbox|microsoft.com,live.com,microsoftonline.com,office.com,office365.com,outlook.com,sharepoint.com,onedrive.com,msn.com,windows.net,azure.com,skype.com,xbox.com,microsoft365.com,msauth.net,msftauth.net,bing.com,windows.com,azurewebsites.net,microsoftonline.us,hotmail.com,visualstudio.com,cloud.microsoft,office.net,live.net|https://login.microsoftonline.com/
Apple|apple id,icloud,apple account,apple,itunes,find my iphone|apple.com,icloud.com,icloud.com.cn,me.com,mzstatic.com,apple.news,itunes.com,cdn-apple.com|https://account.apple.com/
Amazon|amazon,amazon prime,aws,prime video|amazon.com,amazon.co.uk,amazon.de,amazon.fr,amazon.it,amazon.es,amazon.co.jp,amazon.in,amazon.ca,amazon.com.au,amazon.com.br,amazon.com.mx,amazon.nl,amazon.se,amazon.pl,amazon.com.tr,amazon.ae,amazon.sa,amazon.sg,amazon.eg,amazon.com.be,amazon.ie,amazon.co.za,awsstatic.com,primevideo.com,media-amazon.com,a2z.com,amazonpay.com,amazon.jobs,kindle.com,audible.com,ssl-images-amazon.com,amazonaws.com|https://www.amazon.com/
Netflix|netflix|netflix.com,nflxext.com,netflix.net,nflximg.net|https://www.netflix.com/login
Spotify|spotify|spotify.com,scdn.co,spotifycdn.com|https://accounts.spotify.com/
Disney+|disney+,disney plus,disneyplus|disneyplus.com,disney.com,go.com,hotstar.com|https://www.disneyplus.com/login
Hulu|hulu|hulu.com,disneyplus.com|https://www.hulu.com/
HBO Max|hbo max|hbomax.com,max.com,hbo.com|https://www.hbomax.com/
Twitch|twitch|twitch.tv,ttvnw.net|https://www.twitch.tv/login
Yahoo|yahoo,yahoo mail|yahoo.com,yahoo.co.jp,yimg.com,aol.com,yahoo.net,oath.com,yahooinc.com,ymail.com|https://login.yahoo.com/
AOL|aol mail,aol login,aol|aol.com,yahoo.com|https://login.aol.com/
Proton|protonmail,proton mail|proton.me,protonmail.com,protonvpn.com|https://account.proton.me/
Zoho|zoho|zoho.com,zoho.eu,zoho.in,zohopublic.com,zoho.com.au,zohocorp.com|https://accounts.zoho.com/
GMX|gmx|gmx.net,gmx.com,gmx.de,gmx.at,gmx.ch|https://www.gmx.net/
WEB.DE|web.de|web.de|https://web.de/
T-Online|t-online,telekom login|t-online.de,telekom.de,telekom.com|https://email.t-online.de/
Orange|orange mail,orange espace client|orange.fr,orange.com,orange.es,orange.pl,orange.ro,orange.be|https://login.orange.fr/
Free|free mobile,freebox|free.fr,iliad.fr|https://mobile.free.fr/
SFR|sfr mail,sfr|sfr.fr,sfr.com|https://www.sfr.fr/
Naver|naver,네이버|naver.com,naver.net,pstatic.net,navercorp.com|https://nid.naver.com/
Daum|daum,kakao,카카오|daum.net,kakao.com,kakaocorp.com|https://accounts.kakao.com/
QQ|qq mail,qq邮箱|qq.com,tencent.com|https://mail.qq.com/
NetEase Mail|netease,网易邮箱|163.com,126.com,netease.com|https://mail.163.com/
Mail.ru|mail.ru|mail.ru,vk.com|https://account.mail.ru/
Yandex|yandex,яндекс|yandex.ru,yandex.com,ya.ru,yandex.net,yandex.kz,yandex.com.tr|https://passport.yandex.com/
Dropbox|dropbox|dropbox.com,dropboxstatic.com,dropbox.tech,dropboxusercontent.com,dropboxforum.com|https://www.dropbox.com/login
WeTransfer|wetransfer|wetransfer.com|https://wetransfer.com/
DocuSign|docusign|docusign.com,docusign.net|https://account.docusign.com/
Adobe|adobe,adobe acrobat,adobe document cloud|adobe.com,adobelogin.com,adobe.io,typekit.net,behance.net,acrobat.com|https://account.adobe.com/
Canva|canva|canva.com,canva.site|https://www.canva.com/login
GitHub|github|github.com,githubusercontent.com,github.dev,githubassets.com,githubstatus.com|https://github.com/login
OpenAI|openai,chatgpt|openai.com,chatgpt.com,oaistatic.com|https://chatgpt.com/
Claude|claude ai,anthropic|claude.ai,anthropic.com,claude.com|https://claude.ai/
Salesforce|salesforce|salesforce.com,force.com,salesforce-sites.com,exacttarget.com|https://login.salesforce.com/
Okta|okta|okta.com,oktapreview.com,okta-emea.com,oktacdn.com|https://www.okta.com/login/
Intuit|intuit,quickbooks,turbotax,mailchimp|intuit.com,quickbooks.com,turbotax.com,mailchimp.com|https://accounts.intuit.com/
DocHub|dochub|dochub.com|https://dochub.com/
Zoom|zoom meeting,zoom workplace|zoom.us,zoom.com|https://zoom.us/signin
Slack|slack|slack.com,slack-edge.com|https://slack.com/signin
Webex|webex|webex.com,cisco.com|https://signin.webex.com/
Shopify|shopify|shopify.com,myshopify.com,shop.app|https://accounts.shopify.com/
WordPress|wordpress.com|wordpress.com,wordpress.org,wp.com,automattic.com|https://wordpress.com/log-in
GoDaddy|godaddy|godaddy.com,secureserver.net|https://sso.godaddy.com/
Hostinger|hostinger|hostinger.com,hostinger.in,hostinger.co.uk|https://auth.hostinger.com/
OVH|ovhcloud,ovh|ovh.com,ovhcloud.com,ovh.net|https://www.ovh.com/auth/
STRATO|strato ag,strato.de|strato.de,strato-hosting.co.uk,strato.nl,strato.es|https://www.strato.de/
IONOS|ionos,1&1|ionos.com,ionos.de,ionos.co.uk,ionos.fr,ionos.es,1and1.com|https://login.ionos.com/
Network Solutions|network solutions|networksolutions.com,web.com|https://www.networksolutions.com/
Roundcube|roundcube||
Zimbra|zimbra|zimbra.com|
cPanel|cpanel|cpanel.net,cpanel.com|
Steam|steam,steam community,steampowered|steampowered.com,steamcommunity.com,steamstatic.com,valvesoftware.com|https://store.steampowered.com/login/
Roblox|roblox|roblox.com,rbxcdn.com,rbx.com|https://www.roblox.com/login
Epic Games|epic games,fortnite|epicgames.com,fortnite.com,unrealengine.com|https://www.epicgames.com/id/login
PlayStation|playstation,psn|playstation.com,sony.com,sonyentertainmentnetwork.com|https://www.playstation.com/
Nintendo|nintendo|nintendo.com,nintendo.net,nintendo.co.jp|https://accounts.nintendo.com/
EA|electronic arts|ea.com|https://www.ea.com/
Riot Games|riot games,league of legends,valorant|riotgames.com,leagueoflegends.com,playvalorant.com|https://account.riotgames.com/
Garena|garena,free fire|garena.com,garena.sg|https://account.garena.com/
PUBG Mobile|pubg mobile|pubgmobile.com,midasbuy.com|https://www.pubgmobile.com/
PayPal|paypal|paypal.com,paypal.me,paypalobjects.com,braintreepayments.com|https://www.paypal.com/signin
Venmo|venmo|venmo.com|https://venmo.com/
Cash App|cash app,cashapp|cash.app,squareup.com|https://cash.app/
Stripe|stripe|stripe.com|https://dashboard.stripe.com/
Wise|wise transfer,transferwise|wise.com,transferwise.com|https://wise.com/login
Revolut|revolut|revolut.com|https://app.revolut.com/
Klarna|klarna|klarna.com|https://app.klarna.com/
Visa|verified by visa|visa.com|https://www.visa.com/
Mastercard|mastercard securecode|mastercard.com,mastercard.us|https://www.mastercard.com/
American Express|american express,amex|americanexpress.com,amexglobalbusinesstravel.com,aexp-static.com|https://www.americanexpress.com/
Chase|chase bank,jpmorgan chase,chase online|chase.com,jpmorgan.com,jpmorganchase.com|https://www.chase.com/
Bank of America|bank of america|bankofamerica.com,bofa.com,ml.com|https://www.bankofamerica.com/
Wells Fargo|wells fargo|wellsfargo.com,wellsfargoadvisors.com|https://www.wellsfargo.com/
Citi|citibank,citi online|citi.com,citibank.com,citicards.com,citibankonline.com|https://www.citi.com/
Capital One|capital one|capitalone.com|https://www.capitalone.com/
US Bank|u.s. bank,us bank|usbank.com|https://www.usbank.com/
PNC|pnc bank|pnc.com|https://www.pnc.com/
Truist|truist|truist.com|https://www.truist.com/
Navy Federal|navy federal|navyfederal.org|https://www.navyfederal.org/
USAA|usaa|usaa.com|https://www.usaa.com/
Citizens Bank|citizens bank|citizensbank.com,citizensbankonline.com|https://www.citizensbank.com/
Charles Schwab|charles schwab|schwab.com|https://www.schwab.com/
Fidelity|fidelity investments|fidelity.com|https://www.fidelity.com/
Robinhood|robinhood|robinhood.com|https://robinhood.com/login
HSBC|hsbc|hsbc.com,hsbc.co.uk,hsbc.com.hk,hsbc.fr,hsbc.com.mx,hsbc.ca,hsbc.com.sg,hsbc.co.in,hsbc.com.au,hsbcnet.com|https://www.hsbc.com/
Barclays|barclays,barclaycard|barclays.co.uk,barclays.com,barclaycard.co.uk,barclaysus.com|https://www.barclays.co.uk/
Lloyds Bank|lloyds bank|lloydsbank.com,lloydsbank.co.uk,lloydsbankinggroup.com|https://www.lloydsbank.com/
NatWest|natwest|natwest.com|https://www.natwest.com/
Halifax|halifax online|halifax.co.uk,halifax-online.co.uk|https://www.halifax.co.uk/
Santander|santander|santander.com,santander.co.uk,bancosantander.es,santander.com.br,santander.com.mx,santander.pl,santander.pt,santander.cl,santander.com.ar,santanderbank.com,santander.de|https://www.santander.com/
Monzo|monzo|monzo.com|https://monzo.com/
BBVA|bbva|bbva.com,bbva.es,bbva.mx,bbva.com.co,bbva.pe,bbva.com.ar|https://www.bbva.com/
CaixaBank|caixabank|caixabank.es,caixabank.com|https://www.caixabank.es/
ING|ing bank,ing direct,ing-diba|ing.com,ing.nl,ing.de,ing.es,ing.be,ing.it,ing.pl,ing.com.au,ing.ro|https://www.ing.com/
Rabobank|rabobank|rabobank.nl,rabobank.com|https://www.rabobank.nl/
ABN AMRO|abn amro|abnamro.nl,abnamro.com|https://www.abnamro.nl/
KBC|kbc|kbc.be,kbc.com|https://www.kbc.be/
Argenta|argenta|argenta.be|https://www.argenta.be/
Sparkasse|sparkasse|sparkasse.de|https://www.sparkasse.de/
Volksbank|volksbank,vr-bank,raiffeisenbank|vr.de,volksbank.de,volksbank.at,raiffeisen.at,raiffeisen.ch|https://www.vr.de/
Commerzbank|commerzbank|commerzbank.de,commerzbank.com|https://www.commerzbank.de/
Deutsche Bank|deutsche bank|deutsche-bank.de,db.com|https://www.deutsche-bank.de/
Postbank|postbank|postbank.de|https://www.postbank.de/
PostFinance|postfinance|postfinance.ch|https://www.postfinance.ch/
UBS|ubs e-banking|ubs.com|https://www.ubs.com/
BNP Paribas|bnp paribas|bnpparibas,bnpparibas.com,bnpparibas.net,mabanque.bnpparibas,bnpparibasfortis.be|https://mabanque.bnpparibas/
Crédit Agricole|credit agricole,crédit agricole|credit-agricole.fr,credit-agricole.it,credit-agricole.com,credit-agricole.pl|https://www.credit-agricole.fr/
Société Générale|société générale,societe generale|societegenerale.fr,sg.fr,societegenerale.com|https://particuliers.sg.fr/
La Banque Postale|banque postale|labanquepostale.fr|https://www.labanquepostale.fr/
Intesa Sanpaolo|intesa sanpaolo|intesasanpaolo.com|https://www.intesasanpaolo.com/
UniCredit|unicredit|unicredit.it,unicreditgroup.eu,unicredit.de,unicreditbank.cz,unicredit.ro|https://www.unicredit.it/
Poste Italiane|poste italiane,posteitaliane,postepay|poste.it,posteitaliane.it,postepay.it|https://www.poste.it/
Nubank|nubank|nubank.com.br,nu.com.mx,nubank.com|https://nubank.com.br/
Itaú|banco itaú,banco itau|itau.com.br,itau.com,itau.cl|https://www.itau.com.br/
Bradesco|bradesco|bradesco.com.br,banco.bradesco|https://banco.bradesco/
Banco do Brasil|banco do brasil|bb.com.br|https://www.bb.com.br/
Caixa|caixa econômica,caixa economica|caixa.gov.br|https://www.caixa.gov.br/
Sicoob|sicoob|sicoob.com.br|https://www.sicoob.com.br/
Mercado Libre|mercado libre,mercado livre,mercadolibre,mercadolivre,mercado pago|mercadolibre.com,mercadolivre.com.br,mercadopago.com,mercadopago.com.br,mercadolibre.com.ar,mercadolibre.com.mx,mercadolibre.com.co,mercadolibre.cl,mlstatic.com|https://www.mercadolibre.com/
Bancolombia|bancolombia|bancolombia.com,bancolombia.com.co|https://www.bancolombia.com/
State Bank of India|state bank of india,onlinesbi|sbi.co.in,onlinesbi.com,onlinesbi.sbi,sbi.bank.in,sbicard.com,bank.sbi|https://www.onlinesbi.sbi/
HDFC Bank|hdfc|hdfcbank.com,hdfc.com,hdfcbank.net,hdfc.bank.in|https://www.hdfcbank.com/
ICICI Bank|icici|icicibank.com,icici.com,icici.bank.in|https://www.icicibank.com/
Axis Bank|axis bank|axisbank.com,axis.bank.in,axisbank.co.in|https://www.axisbank.com/
Paytm|paytm|paytm.com,paytm.in,paytmbank.com|https://paytm.com/
PhonePe|phonepe|phonepe.com|https://www.phonepe.com/
DBS|dbs bank,posb|dbs.com,dbs.com.sg,posb.com.sg|https://www.dbs.com.sg/
OCBC|ocbc|ocbc.com|https://www.ocbc.com/
Maybank|maybank|maybank2u.com.my,maybank.com|https://www.maybank2u.com.my/
Commonwealth Bank|commbank,commonwealth bank,netbank|commbank.com.au|https://www.commbank.com.au/
ANZ|anz internet banking|anz.com,anz.com.au,anz.co.nz|https://www.anz.com.au/
Westpac|westpac|westpac.com.au,westpac.co.nz|https://www.westpac.com.au/
NAB|national australia bank|nab.com.au|https://www.nab.com.au/
RBC|royal bank of canada,rbc royal bank|rbc.com,royalbank.com,rbcroyalbank.com|https://www.rbcroyalbank.com/
TD Bank|td bank,td canada trust|td.com,tdbank.com,tdcanadatrust.com|https://www.td.com/
Scotiabank|scotiabank|scotiabank.com,scotiabank.com.mx|https://www.scotiabank.com/
Interac|interac e-transfer|interac.ca|https://www.interac.ca/
SMBC|smbc,三井住友|smbc.co.jp,smbc-card.com,smbcgroup.com,vpass.ne.jp|https://www.smbc.co.jp/
MUFG|mufg,三菱ufj|mufg.jp|https://www.bk.mufg.jp/
Mizuho|みずほ銀行,mizuho bank|mizuhobank.co.jp,mizuho-fg.co.jp|https://www.mizuhobank.co.jp/
SBI Securities|sbi証券,sbi securities|sbisec.co.jp,sbi.co.jp|https://www.sbisec.co.jp/
Rakuten|rakuten,楽天|rakuten.co.jp,rakuten.com,rakuten-card.co.jp,rakuten-sec.co.jp,rakuten-bank.co.jp,rakuten.ne.jp|https://www.rakuten.co.jp/
JCB|jcbカード,my jcb,myjcb|jcb.co.jp,jcb.jp|https://www.jcb.co.jp/
Saison Card|セゾンカード|saisoncard.co.jp|https://www.saisoncard.co.jp/
NTT Docomo|d account,dアカウント,docomo|docomo.ne.jp,docomo.com,nttdocomo.co.jp|https://www.docomo.ne.jp/
Mercari|mercari,メルカリ|mercari.com,mercari.jp|https://jp.mercari.com/
JR East|えきねっと,eki-net|eki-net.com,jreast.co.jp|https://www.eki-net.com/
Coinbase|coinbase|coinbase.com|https://login.coinbase.com/
Binance|binance|binance.com,binance.us,binance.info,bnbstatic.com|https://accounts.binance.com/
Kraken|kraken exchange,kraken login|kraken.com|https://www.kraken.com/
MetaMask|metamask|metamask.io,consensys.io,consensys.net|https://metamask.io/
Ledger|ledger live,ledger wallet,ledger nano|ledger.com|https://www.ledger.com/
Trezor|trezor|trezor.io,satoshilabs.com|https://trezor.io/
Trust Wallet|trust wallet,trustwallet|trustwallet.com|https://trustwallet.com/
Phantom|phantom wallet|phantom.app,phantom.com|https://phantom.com/
Uniswap|uniswap|uniswap.org|https://app.uniswap.org/
OpenSea|opensea|opensea.io|https://opensea.io/
Crypto.com|crypto.com|crypto.com|https://crypto.com/
Gemini Exchange|gemini exchange|gemini.com|https://exchange.gemini.com/
Uphold|uphold|uphold.com|https://uphold.com/
Bybit|bybit|bybit.com|https://www.bybit.com/
OKX|okx|okx.com|https://www.okx.com/
KuCoin|kucoin|kucoin.com|https://www.kucoin.com/
Blockchain.com|blockchain.com|blockchain.com,blockchain.info|https://login.blockchain.com/
Exodus|exodus wallet|exodus.com,exodus.io|https://www.exodus.com/
DHL|dhl|dhl.com,dhl.de,dhl.co.uk,dhl.fr,dhl.it,dhlparcel.nl|https://www.dhl.com/
FedEx|fedex|fedex.com|https://www.fedex.com/
UPS|ups tracking,ups delivery,united parcel service|ups.com|https://www.ups.com/
USPS|usps,united states postal service,u.s. postal service|usps.com,usps.gov|https://www.usps.com/
Royal Mail|royal mail|royalmail.com|https://www.royalmail.com/
Evri|evri|evri.com,myhermes.co.uk|https://www.evri.com/
DPD|dpd|dpd.com,dpd.co.uk,dpd.de,dpd.fr,dpd.ie,dpd.nl|https://www.dpd.com/
La Poste|la poste,colissimo,chronopost|laposte.fr,colissimo.fr,chronopost.fr|https://www.laposte.fr/
Correos|correos|correos.es,correos.com|https://www.correos.es/
Swiss Post|swiss post,die post|post.ch,swisspost.ch|https://www.post.ch/
PostNL|postnl|postnl.nl|https://www.postnl.nl/
PostNord|postnord|postnord.se,postnord.dk,postnord.com,postnord.no|https://www.postnord.com/
bpost|bpost|bpost.be|https://www.bpost.be/
Australia Post|australia post,auspost|auspost.com.au|https://auspost.com.au/
India Post|india post|indiapost.gov.in|https://www.indiapost.gov.in/
Yamato|ヤマト運輸,kuroneko|kuronekoyamato.co.jp|https://www.kuronekoyamato.co.jp/
eBay|ebay|ebay.com,ebay.co.uk,ebay.de,ebay.fr,ebay.it,ebay.es,ebay.com.au,ebay.ca,ebayimg.com,ebaystatic.com,ebay.at,ebay.ch,ebay.nl,ebay.ie|https://signin.ebay.com/
Walmart|walmart|walmart.com,walmart.ca,walmart.com.mx|https://www.walmart.com/
AliExpress|aliexpress|aliexpress.com,alibaba.com,alicdn.com,aliexpress.us|https://www.aliexpress.com/
Alibaba|alibaba|alibaba.com,alicdn.com,1688.com,taobao.com,alibabacloud.com,aliyun.com|https://login.alibaba.com/
Shopee|shopee|shopee.com,shopee.sg,shopee.co.id,shopee.com.my,shopee.ph,shopee.co.th,shopee.vn,shopee.tw,shopee.com.br|https://shopee.com/
Flipkart|flipkart|flipkart.com|https://www.flipkart.com/
Allegro|allegro lokalnie,allegro.pl|allegro.pl,allegrolokalnie.pl|https://allegro.pl/
OLX|olx|olx.pl,olx.com,olx.com.br,olx.ro,olx.ua,olx.pt,olx.bg,olx.in|https://www.olx.com/
Vinted|vinted|vinted.com,vinted.fr,vinted.co.uk,vinted.de,vinted.it,vinted.es,vinted.nl,vinted.pl,vinted.be|https://www.vinted.com/
Leboncoin|leboncoin|leboncoin.fr|https://www.leboncoin.fr/
Kleinanzeigen|kleinanzeigen|kleinanzeigen.de,ebay-kleinanzeigen.de|https://www.kleinanzeigen.de/
Marktplaats|marktplaats|marktplaats.nl|https://www.marktplaats.nl/
Etsy|etsy|etsy.com,etsystatic.com|https://www.etsy.com/signin
Costco|costco|costco.com,costco.ca,costco.co.uk|https://www.costco.com/
Booking.com|booking.com,booking|booking.com,bstatic.com|https://www.booking.com/
Airbnb|airbnb|airbnb.com,airbnb.co.uk,airbnb.fr,airbnb.de,airbnb.es,airbnb.it,airbnb.co.in,muscache.com,airbnb.com.au,airbnb.ca|https://www.airbnb.com/login
Expedia|expedia|expedia.com,expedia.co.uk,hotels.com,vrbo.com|https://www.expedia.com/
Uber|uber|uber.com,ubereats.com|https://auth.uber.com/
AT&T|at&t,at&amp;t,att mail,currently from at|att.com,att.net,att-mail.com|https://www.att.com/
Verizon|verizon|verizon.com,verizonwireless.com|https://www.verizon.com/
T-Mobile|t-mobile|t-mobile.com,telekom.de,t-mobile.nl,t-mobile.pl,t-mobile.cz|https://www.t-mobile.com/
Xfinity|xfinity,comcast|xfinity.com,comcast.com,comcast.net|https://login.xfinity.com/
Spectrum|spectrum.net,charter spectrum|spectrum.net,spectrum.com,charter.com|https://www.spectrum.net/
Cox|cox communications|cox.com,cox.net|https://www.cox.com/
BT|bt email,bt yahoo,british telecom|bt.com,btinternet.com|https://www.bt.com/
Vodafone|vodafone|vodafone.com,vodafone.de,vodafone.co.uk,vodafone.it,vodafone.es,vodafone.in,vodafone.com.au|https://www.vodafone.com/
O2|o2 account|o2.co.uk,o2online.de,o2.cz|https://www.o2.co.uk/
EE|ee account|ee.co.uk|https://ee.co.uk/
Telstra|telstra|telstra.com.au,telstra.com|https://www.telstra.com.au/
Optus|optus|optus.com.au|https://www.optus.com.au/
Swisscom|swisscom|swisscom.ch,bluewin.ch,swisscom.com|https://www.swisscom.ch/
Movistar|movistar|movistar.es,movistar.com,movistar.com.ar,movistar.cl,movistar.co|https://www.movistar.es/
Rogers|rogers communications|rogers.com|https://www.rogers.com/
IRS|internal revenue service|irs.gov|https://www.irs.gov/
Social Security|social security administration|ssa.gov|https://www.ssa.gov/
HMRC|hmrc,hm revenue|www.gov.uk,gov.uk|https://www.gov.uk/
NHS|nhs login|nhs.uk,www.nhs.uk|https://www.nhs.uk/
GOV.UK|gov.uk|gov.uk,www.gov.uk|https://www.gov.uk/
myGov|mygov,australian taxation office|my.gov.au,ato.gov.au,australia.gov.au,servicesaustralia.gov.au|https://my.gov.au/
Service Canada|service canada,canada revenue agency|canada.ca,cra-arc.gc.ca|https://www.canada.ca/
Ameli|ameli,assurance maladie|ameli.fr|https://www.ameli.fr/
Impôts|impots.gouv|impots.gouv.fr|https://www.impots.gouv.fr/
ANTAI|antai|antai.gouv.fr|https://www.antai.gouv.fr/
Agenzia delle Entrate|agenzia delle entrate|agenziaentrate.gov.it|https://www.agenziaentrate.gov.it/
INPS|inps|inps.it|https://www.inps.it/
SwissPass|swisspass|swisspass.ch,sbb.ch|https://www.swisspass.ch/
E-ZPass|e-zpass,ezpass|e-zpassny.com,ezpassnj.com,e-zpassiag.com,ezdrivema.com|https://www.e-zpassiag.com/
Punktum dk|punktum dk|punktum.dk|https://punktum.dk/
Tesla|tesla account|tesla.com|https://auth.tesla.com/
Trust Pilot|trustpilot|trustpilot.com|https://www.trustpilot.com/
Cloudflare|cloudflare dashboard|cloudflare.com|https://dash.cloudflare.com/
bet365|bet365|bet365.com,bet365.es,bet365.it,bet365.com.au|https://www.bet365.com/
`;

export type Brand = { name: string; words: RegExp; plain: string[]; sites: Set<string>; go: string };
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
export const BRANDS: Brand[] = RAW.trim().split("\n").map((l) => {
  const [name, words, sites, go] = l.split("|");
  const plain = words.split(",").filter(Boolean);
  return { name, plain, words: new RegExp(`(?<![\\p{L}\\p{N}])(?:${plain.map(esc).join("|")})(?![\\p{L}\\p{N}])`, "iu"), sites: new Set(sites ? sites.split(",") : []), go: go ?? "" };
});
