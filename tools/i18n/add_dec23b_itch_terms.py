"""Dec 23b itch.io items: the way out of an unreadable save (android/web/src/core/save-rescue.js, mobile.js saveRescue) and
Settings › Replays & Stats › Save Replays on This Device (replays.js localReplaysOn), in all 12 languages.

After this, run tools/i18n/build_bundles.py (the release build does). Existing translations are never overwritten.
Re-running changes nothing.
usage: add_dec23b_itch_terms.py [root]   (root defaults to the repository)"""

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools"))
from safe_write import (
    write_text,
)  # a plain write fails while a scanner maps the file (Errno 22)

LANGS = ("de", "es", "fr", "it", "pt", "ja", "ko", "zh", "zh-tw", "ar", "tr", "id")
# English: (de, es, fr, it, pt, ja, ko, zh, zh-tw, ar, tr, id)
TERMS = {
    "Save Replays on This Device": (
        "Replays auf diesem Gerät speichern",
        "Guardar repeticiones en este dispositivo",
        "Enregistrer les replays sur cet appareil",
        "Salva i replay su questo dispositivo",
        "Salvar replays neste dispositivo",
        "この端末にリプレイを保存",
        "이 기기에 리플레이 저장",
        "在此设备上保存回放",
        "在此裝置上儲存回放",
        "حفظ الإعادات على هذا الجهاز",
        "Tekrarları bu cihaza kaydet",
        "Simpan replay di perangkat ini",
    ),
    "Keeps your last 100 duels for Run History and uploading. Off, new duels are not saved; the ones already saved stay.": (
        "Behält deine letzten 100 Duelle für den Run-Verlauf und zum Hochladen. Aus: Neue Duelle werden nicht gespeichert, bereits gespeicherte bleiben.",
        "Guarda tus últimos 100 duelos para el historial de partidas y para subirlos. Desactivado, los duelos nuevos no se guardan; los ya guardados se quedan.",
        "Conserve tes 100 derniers duels pour l'historique des parties et l'envoi. Désactivé, les nouveaux duels ne sont pas enregistrés ; ceux déjà enregistrés restent.",
        "Conserva gli ultimi 100 duelli per la cronologia delle partite e il caricamento. Disattivato, i nuovi duelli non vengono salvati; quelli già salvati restano.",
        "Guarda seus últimos 100 duelos para o histórico de partidas e para enviar. Desligado, duelos novos não são salvos; os já salvos ficam.",
        "直近100回のデュエルをラン履歴とアップロード用に保存します。オフにすると新しいデュエルは保存されず、保存済みのものは残ります。",
        "최근 100번의 듀얼을 런 기록과 업로드용으로 보관합니다. 끄면 새 듀얼은 저장되지 않고, 이미 저장된 듀얼은 남습니다.",
        "保留你最近 100 场决斗，用于冒险记录和上传。关闭后不再保存新的决斗，已保存的会保留。",
        "保留你最近 100 場決鬥，用於冒險紀錄和上傳。關閉後不再儲存新的決鬥，已儲存的會保留。",
        "يحتفظ بآخر 100 مبارزة لسجل الجولات وللرفع. عند الإيقاف لا تُحفظ المبارزات الجديدة، وتبقى المحفوظة.",
        "Son 100 düellonu oyun geçmişi ve yükleme için saklar. Kapalıyken yeni düellolar kaydedilmez; kaydedilmiş olanlar kalır.",
        "Menyimpan 100 duel terakhirmu untuk Riwayat Run dan unggahan. Jika mati, duel baru tidak disimpan; yang sudah tersimpan tetap ada.",
    ),
    "Replays are kept in the game's own storage on this device (the browser's site data on the web, the app's data in the apps), not as files you can open. Clearing the game's data deletes them. They are only uploaded when you press Upload Replays or send a flag.": (
        "Replays liegen im eigenen Speicher des Spiels auf diesem Gerät (im Web in den Websitedaten des Browsers, in den Apps in den App-Daten), nicht als Dateien, die du öffnen kannst. Wenn du die Daten des Spiels löschst, sind sie weg. Hochgeladen werden sie nur, wenn du Wiederholungen hochladen drückst oder eine Meldung sendest.",
        "Las repeticiones se guardan en el almacenamiento propio del juego en este dispositivo (los datos del sitio del navegador en la web, los datos de la app en las apps), no como archivos que puedas abrir. Borrar los datos del juego las elimina. Solo se suben cuando pulsas Subir repeticiones o envías un aviso.",
        "Les replays sont gardés dans le stockage propre du jeu sur cet appareil (les données du site dans le navigateur sur le web, les données de l'appli dans les applis), pas sous forme de fichiers que tu peux ouvrir. Effacer les données du jeu les supprime. Ils ne sont envoyés que si tu appuies sur Envoyer les replays ou si tu envoies un signalement.",
        "I replay sono conservati nella memoria del gioco su questo dispositivo (i dati del sito del browser sul web, i dati dell'app nelle app), non come file che puoi aprire. Cancellare i dati del gioco li elimina. Vengono caricati solo quando premi Carica replay o invii una segnalazione.",
        "Os replays ficam no armazenamento do próprio jogo neste dispositivo (os dados do site no navegador na web, os dados do app nos apps), não como arquivos que você possa abrir. Apagar os dados do jogo os remove. Eles só são enviados quando você toca em Enviar replays ou envia um aviso.",
        "リプレイはこの端末のゲーム専用の保存領域（Web版はブラウザのサイトデータ、アプリ版はアプリのデータ）に保存され、開けるファイルにはなりません。ゲームのデータを消去すると削除されます。アップロードされるのは「リプレイをアップロード」を押したときか報告を送ったときだけです。",
        "리플레이는 이 기기의 게임 전용 저장 공간(웹에서는 브라우저의 사이트 데이터, 앱에서는 앱 데이터)에 보관되며, 열 수 있는 파일이 아닙니다. 게임 데이터를 지우면 삭제됩니다. 리플레이 업로드를 누르거나 신고를 보낼 때만 업로드됩니다.",
        "回放保存在此设备上游戏自己的存储空间中（网页版在浏览器的网站数据里，应用版在应用数据里），不是可以打开的文件。清除游戏数据会删除它们。只有在你点击上传回放或发送反馈时才会上传。",
        "回放儲存在此裝置上遊戲自己的儲存空間中（網頁版在瀏覽器的網站資料裡，應用程式版在應用程式資料裡），不是可以開啟的檔案。清除遊戲資料會刪除它們。只有在你點擊上傳回放或送出回報時才會上傳。",
        "تُحفظ الإعادات في مساحة التخزين الخاصة باللعبة على هذا الجهاز (بيانات الموقع في المتصفح على الويب، وبيانات التطبيق في التطبيقات)، وليست ملفات يمكنك فتحها. مسح بيانات اللعبة يحذفها. لا تُرفع إلا عند الضغط على تحميل الاعادة أو عند إرسال بلاغ.",
        "Tekrarlar bu cihazda oyunun kendi depolama alanında tutulur (web'de tarayıcının site verilerinde, uygulamalarda uygulama verilerinde), açabileceğin dosyalar olarak değil. Oyunun verilerini silmek onları da siler. Yalnızca Tekrarları Yükle'ye bastığında ya da bir bildirim gönderdiğinde yüklenirler.",
        "Replay disimpan di penyimpanan milik game di perangkat ini (data situs browser di web, data aplikasi di aplikasi), bukan sebagai file yang bisa kamu buka. Menghapus data game akan menghapusnya. Replay hanya diunggah saat kamu menekan Unggah Replay atau mengirim laporan.",
    ),
    "Your save could not be read": (
        "Dein Spielstand konnte nicht gelesen werden",
        "No se pudo leer tu partida guardada",
        "Ta sauvegarde n'a pas pu être lue",
        "Impossibile leggere il tuo salvataggio",
        "Não foi possível ler o seu progresso salvo",
        "セーブデータを読み込めませんでした",
        "저장 데이터를 읽을 수 없습니다",
        "无法读取你的存档",
        "無法讀取你的存檔",
        "تعذّرت قراءة حفظك",
        "Kaydın okunamadı",
        "Simpanan kamu tidak dapat dibaca",
    ),
    "The saved progress on this device is damaged, so the game cannot load it. Nothing has been deleted.": (
        "Der gespeicherte Fortschritt auf diesem Gerät ist beschädigt, daher kann das Spiel ihn nicht laden. Es wurde nichts gelöscht.",
        "El progreso guardado en este dispositivo está dañado, así que el juego no puede cargarlo. No se ha borrado nada.",
        "La progression enregistrée sur cet appareil est endommagée, le jeu ne peut donc pas la charger. Rien n'a été supprimé.",
        "I progressi salvati su questo dispositivo sono danneggiati, quindi il gioco non può caricarli. Non è stato eliminato nulla.",
        "O progresso salvo neste dispositivo está danificado, então o jogo não consegue carregá-lo. Nada foi apagado.",
        "この端末のセーブデータが破損しているため、ゲームが読み込めません。何も削除されていません。",
        "이 기기에 저장된 진행 상황이 손상되어 게임이 불러올 수 없습니다. 아무것도 삭제되지 않았습니다.",
        "此设备上的存档已损坏，游戏无法读取。没有删除任何内容。",
        "此裝置上的存檔已損壞，遊戲無法讀取。沒有刪除任何內容。",
        "التقدم المحفوظ على هذا الجهاز تالف، لذا لا تستطيع اللعبة تحميله. لم يُحذف أي شيء.",
        "Bu cihazdaki kayıtlı ilerleme bozuk, bu yüzden oyun onu yükleyemiyor. Hiçbir şey silinmedi.",
        "Progres yang tersimpan di perangkat ini rusak, jadi game tidak bisa memuatnya. Tidak ada yang dihapus.",
    ),
    "Restore your save": (
        "Spielstand wiederherstellen",
        "Restaurar tu partida",
        "Restaurer ta sauvegarde",
        "Ripristina il salvataggio",
        "Restaurar seu progresso",
        "セーブデータを復元",
        "저장 데이터 복원",
        "恢复你的存档",
        "還原你的存檔",
        "استعادة حفظك",
        "Kaydını geri yükle",
        "Pulihkan simpananmu",
    ),
    "If a damaged save stops the game from starting, you can replace it here.": (
        "Wenn ein beschädigter Spielstand den Start verhindert, kannst du ihn hier ersetzen.",
        "Si una partida dañada impide que el juego se inicie, puedes reemplazarla aquí.",
        "Si une sauvegarde endommagée empêche le jeu de démarrer, tu peux la remplacer ici.",
        "Se un salvataggio danneggiato impedisce l'avvio del gioco, puoi sostituirlo qui.",
        "Se um progresso danificado impede o jogo de iniciar, você pode substituí-lo aqui.",
        "破損したセーブデータのせいでゲームが起動しない場合は、ここで置き換えられます。",
        "손상된 저장 데이터 때문에 게임이 시작되지 않으면 여기서 교체할 수 있습니다.",
        "如果损坏的存档导致游戏无法启动，你可以在这里替换它。",
        "如果損壞的存檔導致遊戲無法啟動，你可以在這裡替換它。",
        "إذا كان حفظ تالف يمنع اللعبة من البدء، يمكنك استبداله هنا.",
        "Bozuk bir kayıt oyunun açılmasını engelliyorsa, onu burada değiştirebilirsin.",
        "Jika simpanan yang rusak membuat game tidak bisa dimulai, kamu bisa menggantinya di sini.",
    ),
    "A copy of the save on this device is kept, so you can still send it to us.": (
        "Eine Kopie des Spielstands auf diesem Gerät wird aufbewahrt, du kannst sie uns also noch schicken.",
        "Se guarda una copia de la partida de este dispositivo, así que aún puedes enviárnosla.",
        "Une copie de la sauvegarde de cet appareil est conservée, tu peux donc encore nous l'envoyer.",
        "Una copia del salvataggio di questo dispositivo viene conservata, quindi puoi ancora inviarcela.",
        "Uma cópia do progresso deste dispositivo é guardada, então você ainda pode enviá-la para nós.",
        "この端末のセーブデータのコピーを残してあるので、あとで送ることもできます。",
        "이 기기의 저장 데이터 사본을 보관하므로 나중에 보내 줄 수도 있습니다.",
        "此设备上的存档已保留一份副本，你仍然可以发给我们。",
        "此裝置上的存檔已保留一份副本，你仍然可以傳給我們。",
        "تُحفظ نسخة من حفظ هذا الجهاز، لذا لا يزال بإمكانك إرسالها إلينا.",
        "Bu cihazdaki kaydın bir kopyası saklanıyor, yani onu bize hâlâ gönderebilirsin.",
        "Salinan simpanan di perangkat ini disimpan, jadi kamu masih bisa mengirimkannya ke kami.",
    ),
    "A copy of the save on this device could not be kept. Take it with you before you replace it.": (
        "Eine Kopie des Spielstands auf diesem Gerät konnte nicht aufbewahrt werden. Nimm ihn mit, bevor du ihn ersetzt.",
        "No se pudo guardar una copia de la partida de este dispositivo. Llévatela antes de reemplazarla.",
        "Une copie de la sauvegarde de cet appareil n'a pas pu être conservée. Récupère-la avant de la remplacer.",
        "Non è stato possibile conservare una copia del salvataggio di questo dispositivo. Portalo con te prima di sostituirlo.",
        "Não foi possível guardar uma cópia do progresso deste dispositivo. Leve-o com você antes de substituí-lo.",
        "この端末のセーブデータのコピーを残せませんでした。置き換える前に持ち出してください。",
        "이 기기의 저장 데이터 사본을 보관할 수 없습니다. 교체하기 전에 따로 챙겨 두세요.",
        "无法保留此设备上存档的副本。替换之前请先把它带走。",
        "無法保留此裝置上存檔的副本。替換之前請先把它帶走。",
        "تعذّر الاحتفاظ بنسخة من حفظ هذا الجهاز. خذه معك قبل أن تستبدله.",
        "Bu cihazdaki kaydın bir kopyası saklanamadı. Değiştirmeden önce onu yanına al.",
        "Salinan simpanan di perangkat ini tidak dapat disimpan. Bawa dulu sebelum kamu menggantinya.",
    ),
    "Restore my cloud save": (
        "Meinen Cloud-Spielstand wiederherstellen",
        "Restaurar mi partida en la nube",
        "Restaurer ma sauvegarde cloud",
        "Ripristina il mio salvataggio cloud",
        "Restaurar meu salvamento na nuvem",
        "クラウドセーブを復元",
        "내 클라우드 저장 복원",
        "恢复我的云存档",
        "還原我的雲端存檔",
        "استعادة حفظي السحابي",
        "Bulut kaydımı geri yükle",
        "Pulihkan simpanan cloud saya",
    ),
    "Copy the damaged save": (
        "Beschädigten Spielstand kopieren",
        "Copiar la partida dañada",
        "Copier la sauvegarde endommagée",
        "Copia il salvataggio danneggiato",
        "Copiar o progresso danificado",
        "破損したセーブデータをコピー",
        "손상된 저장 데이터 복사",
        "复制损坏的存档",
        "複製損壞的存檔",
        "نسخ الحفظ التالف",
        "Bozuk kaydı kopyala",
        "Salin simpanan yang rusak",
    ),
    "Download the damaged save": (
        "Beschädigten Spielstand herunterladen",
        "Descargar la partida dañada",
        "Télécharger la sauvegarde endommagée",
        "Scarica il salvataggio danneggiato",
        "Baixar o progresso danificado",
        "破損したセーブデータをダウンロード",
        "손상된 저장 데이터 다운로드",
        "下载损坏的存档",
        "下載損壞的存檔",
        "تنزيل الحفظ التالف",
        "Bozuk kaydı indir",
        "Unduh simpanan yang rusak",
    ),
    "Start with a new save": (
        "Mit einem neuen Spielstand beginnen",
        "Empezar con una partida nueva",
        "Commencer avec une nouvelle sauvegarde",
        "Inizia con un nuovo salvataggio",
        "Começar com um novo progresso",
        "新しいセーブデータで始める",
        "새 저장 데이터로 시작",
        "使用新存档开始",
        "使用新存檔開始",
        "البدء بحفظ جديد",
        "Yeni bir kayıtla başla",
        "Mulai dengan simpanan baru",
    ),
    "The damaged save could not be copied and will be replaced. Start with a new save anyway?": (
        "Der beschädigte Spielstand konnte nicht kopiert werden und wird ersetzt. Trotzdem mit einem neuen Spielstand beginnen?",
        "No se pudo copiar la partida dañada y se reemplazará. ¿Empezar con una partida nueva de todos modos?",
        "La sauvegarde endommagée n'a pas pu être copiée et sera remplacée. Commencer quand même avec une nouvelle sauvegarde ?",
        "Il salvataggio danneggiato non è stato copiato e verrà sostituito. Iniziare comunque con un nuovo salvataggio?",
        "Não foi possível copiar o progresso danificado e ele será substituído. Começar com um novo progresso mesmo assim?",
        "破損したセーブデータはコピーできず、置き換えられます。それでも新しいセーブデータで始めますか？",
        "손상된 저장 데이터를 복사하지 못했으며 교체됩니다. 그래도 새 저장 데이터로 시작할까요?",
        "损坏的存档无法复制，将被替换。仍然使用新存档开始吗？",
        "損壞的存檔無法複製，將被替換。仍然使用新存檔開始嗎？",
        "تعذّر نسخ الحفظ التالف وسيُستبدل. هل تريد البدء بحفظ جديد على أي حال؟",
        "Bozuk kayıt kopyalanamadı ve değiştirilecek. Yine de yeni bir kayıtla başlansın mı?",
        "Simpanan yang rusak tidak dapat disalin dan akan diganti. Tetap mulai dengan simpanan baru?",
    ),
    "Cloud save is on. Once the new save makes progress, it replaces your cloud save. To keep your cloud progress, choose Restore my cloud save instead. Start with a new save?": (
        "Cloud-Speicherung ist an. Sobald der neue Spielstand Fortschritt hat, ersetzt er deinen Cloud-Spielstand. Um deinen Cloud-Fortschritt zu behalten, wähle stattdessen Meinen Cloud-Spielstand wiederherstellen. Mit einem neuen Spielstand beginnen?",
        "El guardado en la nube está activado. En cuanto la partida nueva avance, reemplazará tu partida en la nube. Para conservar tu progreso en la nube, elige Restaurar mi partida en la nube. ¿Empezar con una partida nueva?",
        "La sauvegarde cloud est activée. Dès que la nouvelle sauvegarde progresse, elle remplace ta sauvegarde cloud. Pour garder ta progression cloud, choisis plutôt Restaurer ma sauvegarde cloud. Commencer avec une nouvelle sauvegarde ?",
        "Il salvataggio cloud è attivo. Appena il nuovo salvataggio fa progressi, sostituisce il tuo salvataggio cloud. Per tenere i progressi nel cloud, scegli invece Ripristina il mio salvataggio cloud. Iniziare con un nuovo salvataggio?",
        "O salvamento na nuvem está ligado. Assim que o novo progresso avançar, ele substitui seu salvamento na nuvem. Para manter seu progresso na nuvem, escolha Restaurar meu salvamento na nuvem. Começar com um novo progresso?",
        "クラウドセーブがオンです。新しいセーブデータが進むと、クラウドセーブが置き換えられます。クラウドの進行状況を残すには、代わりに「クラウドセーブを復元」を選んでください。新しいセーブデータで始めますか？",
        "클라우드 저장이 켜져 있습니다. 새 저장 데이터에 진행 상황이 생기면 클라우드 저장을 대체합니다. 클라우드 진행 상황을 유지하려면 대신 내 클라우드 저장 복원을 선택하세요. 새 저장 데이터로 시작할까요?",
        "云存档已开启。新存档一有进度，就会替换你的云存档。要保留云端进度，请改选恢复我的云存档。使用新存档开始吗？",
        "雲端存檔已開啟。新存檔一有進度，就會替換你的雲端存檔。要保留雲端進度，請改選還原我的雲端存檔。使用新存檔開始嗎？",
        "الحفظ السحابي مفعّل. بمجرد أن يحقق الحفظ الجديد تقدمًا، سيحل محل حفظك السحابي. للاحتفاظ بتقدمك السحابي، اختر استعادة حفظي السحابي بدلًا من ذلك. هل تريد البدء بحفظ جديد؟",
        "Bulut kaydı açık. Yeni kayıt ilerleme kaydettiğinde bulut kaydının yerini alır. Bulut ilerlemeni korumak için bunun yerine Bulut kaydımı geri yükle'yi seç. Yeni bir kayıtla başlansın mı?",
        "Simpanan cloud aktif. Begitu simpanan baru punya progres, simpanan cloud kamu akan diganti. Untuk mempertahankan progres cloud, pilih Pulihkan simpanan cloud saya. Mulai dengan simpanan baru?",
    ),
    "You started with a new save. A copy of the damaged save is kept on this device: Settings › Saved Data › Other recovery options.": (
        "Du hast mit einem neuen Spielstand begonnen. Eine Kopie des beschädigten Spielstands liegt auf diesem Gerät: Einstellungen › Gespeicherte Daten › Weitere Wiederherstellungsoptionen.",
        "Empezaste con una partida nueva. Hay una copia de la partida dañada en este dispositivo: Ajustes › Datos guardados › Otras opciones de recuperación.",
        "Tu as commencé avec une nouvelle sauvegarde. Une copie de la sauvegarde endommagée est conservée sur cet appareil : Paramètres › Données sauvegardées › Autres options de récupération.",
        "Hai iniziato con un nuovo salvataggio. Una copia del salvataggio danneggiato è conservata su questo dispositivo: Impostazioni › Dati salvati › Altre opzioni di recupero.",
        "Você começou com um novo progresso. Uma cópia do progresso danificado fica neste dispositivo: Configurações › Dados salvos › Outras opções de recuperação.",
        "新しいセーブデータで始めました。破損したセーブデータのコピーはこの端末に残っています：設定 › セーブデータ › その他の復旧方法。",
        "새 저장 데이터로 시작했습니다. 손상된 저장 데이터의 사본은 이 기기에 있습니다: 설정 › 저장 데이터 › 다른 복구 방법.",
        "你已使用新存档开始。损坏存档的副本保留在此设备上：设置 › 存档数据 › 其他恢复选项。",
        "你已使用新存檔開始。損壞存檔的副本保留在此裝置上：設定 › 存檔資料 › 其他還原選項。",
        "بدأت بحفظ جديد. نسخة من الحفظ التالف محفوظة على هذا الجهاز: الإعدادات › البيانات المحفوظة › خيارات الاسترداد الأخرى.",
        "Yeni bir kayıtla başladın. Bozuk kaydın bir kopyası bu cihazda duruyor: Ayarlar › Kayıtlı Veriler › Diğer kurtarma seçenekleri.",
        "Kamu mulai dengan simpanan baru. Salinan simpanan yang rusak disimpan di perangkat ini: Pengaturan › Data Tersimpan › Opsi pemulihan lainnya.",
    ),
    "A damaged save is kept on this device.": (
        "Ein beschädigter Spielstand liegt auf diesem Gerät.",
        "Hay una partida dañada guardada en este dispositivo.",
        "Une sauvegarde endommagée est conservée sur cet appareil.",
        "Su questo dispositivo è conservato un salvataggio danneggiato.",
        "Há um progresso danificado guardado neste dispositivo.",
        "破損したセーブデータがこの端末に残っています。",
        "손상된 저장 데이터가 이 기기에 보관되어 있습니다.",
        "此设备上保留了一份损坏的存档。",
        "此裝置上保留了一份損壞的存檔。",
        "يوجد حفظ تالف محفوظ على هذا الجهاز.",
        "Bu cihazda bozuk bir kayıt saklanıyor.",
        "Ada simpanan rusak yang disimpan di perangkat ini.",
    ),
    "No damaged save is kept on this device.": (
        "Auf diesem Gerät liegt kein beschädigter Spielstand.",
        "No hay ninguna partida dañada guardada en este dispositivo.",
        "Aucune sauvegarde endommagée n'est conservée sur cet appareil.",
        "Su questo dispositivo non è conservato alcun salvataggio danneggiato.",
        "Não há progresso danificado guardado neste dispositivo.",
        "この端末に破損したセーブデータは残っていません。",
        "이 기기에 보관된 손상된 저장 데이터가 없습니다.",
        "此设备上没有保留损坏的存档。",
        "此裝置上沒有保留損壞的存檔。",
        "لا يوجد حفظ تالف محفوظ على هذا الجهاز.",
        "Bu cihazda saklanan bozuk bir kayıt yok.",
        "Tidak ada simpanan rusak yang disimpan di perangkat ini.",
    ),
}
CTX = "Dec 23b: unreadable save way out (save-rescue.js) and Settings › Replays & Stats › Save Replays on This Device"


def main(base=ROOT):
    for values in TERMS.values():
        assert len(values) == len(LANGS)
    added = {}
    for index, lang in enumerate(LANGS):
        path = base / f"assets/data/i18n/ui/{lang}.json"
        table = json.loads(path.read_text(encoding="utf8"))
        fresh = {
            key: values[index] for key, values in TERMS.items() if key not in table
        }
        if fresh:
            table.update(fresh)
            write_text(
                path,
                json.dumps(table, ensure_ascii=False, indent=1) + "\n",
                encoding="utf8",
                newline="\n",
            )
        added[lang] = len(fresh)
    catalog_path = base / "assets/data/i18n/catalog.json"
    rows = json.loads(catalog_path.read_text(encoding="utf8"))
    known = {r["en"] for r in rows}
    fresh = [key for key in TERMS if key not in known]
    for key in fresh:
        rows.append({"group": "ui", "en": key, "kind": "exact", "ctx": CTX})
    if fresh:
        write_text(
            catalog_path,
            json.dumps(rows, ensure_ascii=False, indent=1) + "\n",
            encoding="utf8",
            newline="\n",
        )
    print("added", added, "catalog rows", len(fresh))


if __name__ == "__main__":
    main(Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT)
