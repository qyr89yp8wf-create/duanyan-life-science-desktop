/* Product polish from the 20-round interaction review. Data/authorization remain in their owners. */
(function(){
 
 const dress=dressSelects;
 dressSelects=function(root){
  root.querySelectorAll('select:not([aria-label])').forEach(e=>{const field=e.closest('.lv-field,.rs-field,.field,.label'),label=field?.querySelector(':scope>span,:scope>label');if(label)e.setAttribute('aria-label',label.textContent.trim().replace(/\s*\*.*$/,''));});
  dress(root);
  root.querySelectorAll('select').forEach((e,i)=>{const b=e.previousElementSibling;if(b?.matches('.ctl-dd')){b.dataset.reviewSelect=e.id||e.dataset.lvField||e.dataset.lvDeviceSelect||e.dataset.rsResourceField||e.getAttribute('aria-label')||('select-'+i);syncSelectFeedback(e);}});
  root.querySelectorAll('input[type=file]:not([aria-label])').forEach(e=>e.setAttribute('aria-label',e.hasAttribute('webkitdirectory')?'选择资源文件夹':'选择资源文件'));
  root.querySelectorAll('[data-rs-publish-pick],[data-rs-new-asset]').forEach(e=>{const label=e.closest('label')?.querySelector('strong')?.textContent;if(label)e.setAttribute('aria-label',label);});
 };
 function syncSelectFeedback(select){const button=select?.previousElementSibling;if(!button?.matches('.ctl-dd'))return;for(const attribute of ['aria-invalid','aria-describedby']){const value=select.getAttribute(attribute);if(value)button.setAttribute(attribute,value);else button.removeAttribute(attribute);}}
 const reopenMenu=remenu;remenu=function(){const element=_menuRe&&document.querySelector(_menuRe.sel);if(element?.matches('.ctl-dd[data-review-select]')){element.click();return;}reopenMenu();};
})();
