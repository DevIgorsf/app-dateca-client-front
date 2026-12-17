import { CommonModule } from "@angular/common";
import { MessageComponent } from "./message.component";
import { NgModule } from "@angular/core";

@NgModule({
    imports: [CommonModule, MessageComponent],
    exports: [MessageComponent],
})
export class MessageModule {}
