'use strict';
function mailView(){
 const records=data.mail.filter(rowMatch).map(o=>'<article class="record"><div class="record-top"><div class="avatar">'+glyph('mail')+'</div><div class="record-title"><h3>'+esc(o.label||o.email)+'</h3><small>'+esc(o.email)+'</small></div></div><div class="line"><span class="pill">'+esc(providers[o.provider])+'</span></div>'+(o.notes?'<p>'+esc(o.notes)+'</p>':'')+recordActions('mail',o.id,o.provider!=='other'?btn('Открыть почту','external:'+o.provider):'')+'</article>').join('');
 return '<div class="notice">'+glyph('info')+'<div class="notice-text"><b>Ваши почтовые ящики в одном списке</b>WhiteHub хранит адреса и заметки, а письма открываются в официальном веб-интерфейсе сервиса. Пароли не сохраняются.</div></div>'+toolbar('mail')+(records?'<div class="list-grid">'+records+'</div>':noRecords('mail',filter?'Ничего не найдено':'Почтовые ящики не добавлены','Добавьте адрес и выберите провайдер.'));
}
