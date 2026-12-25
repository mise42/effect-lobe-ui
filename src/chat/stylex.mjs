import { props } from '@stylexjs/stylex'
import { styles as item } from '@lobehub/ui/es/chat/ChatItem/style'
import { styles as list } from '@lobehub/ui/es/chat/ChatList/style'
import { rootStyles as input } from '@lobehub/ui/es/chat/MessageInput/style'

const c = (...styles) => props(...styles).className

export default {
  item: {
    container: c(item.container),
    docs: c(item.container, item.containerDocs),
    avatar: c(item.avatarContainer, item.avatarOffset),
    avatarWithTitle: c(item.avatarContainer, item.avatarWithTitle),
    loadingLeft: c(item.loading, item.loadingLeft),
    loadingRight: c(item.loading, item.loadingRight),
    body: c(item.messageBox, item.messageContainer),
    bodyWithTime: c(item.messageBox, item.messageContainer, item.withTime),
    nameLeft: c(item.name, item.nameLeft),
    nameRight: c(item.name, item.nameRight),
    content: c(item.messageBox, item.messageContent),
    bubble: c(item.messageBubble, item.messageBox, item.narrowFullWidth),
    plain: c(item.messageBox, item.narrowFullWidth),
    editingBubble: c(item.messageBubble, item.messageBox, item.narrowFullWidth, item.editingContainer),
    editingDocs: c(item.messageBox, item.narrowFullWidth, item.editingContainer, item.editingContainerDocs),
    editingInput: c(item.editingInput),
    error: c(item.errorContainer),
    actionsTop: c(item.actionsTop),
    actionsBottom: c(item.actionsBottom),
    spacing: c(item.spacing),
  },
  list: { container: c(list.container), history: c(list.historyDivider) },
  input: c(input.root),
}
