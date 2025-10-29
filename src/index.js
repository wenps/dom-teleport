/**
 * DOM Teleport - 传送 DOM 元素到目标位置，保留其响应式绑定
 */

/**
 * 传送位置枚举
 */
export const TeleportPosition = {
  APPEND: 'append',       // 追加到目标元素内部末尾
  PREPEND: 'prepend',     // 插入到目标元素内部开头
  BEFORE: 'before',       // 插入到目标元素之前
  AFTER: 'after'          // 插入到目标元素之后
};

/**
 * 根据输入获取 DOM 元素
 * @param {string|HTMLElement} input - 元素 ID、选择器或 DOM 元素
 * @returns {HTMLElement|null} - DOM 元素或 null
 */
function getElement(input) {
  if (!input) {
    return null;
  }

  // 如果已经是 DOM 元素，直接返回
  if (input instanceof HTMLElement) {
    return input;
  }

  // 如果是字符串
  if (typeof input === 'string') {
    // 先尝试通过 ID 查找
    let element = document.getElementById(input);
    
    // 如果找不到，再尝试作为选择器查找
    if (!element) {
      element = document.querySelector(input);
    }
    
    return element;
  }

  return null;
}

/**
 * DomTeleport 类 - 管理 DOM 元素的传送
 */
export class DomTeleport {
  /**
   * @param {string|HTMLElement} source - 源元素（ID、选择器或 DOM 元素）
   * @param {Object} options - 配置选项
   * @param {boolean} options.debug - 是否开启调试模式
   */
  constructor(source, options = {}) {
    this.sourceElement = getElement(source);
    this.debug = options.debug || false;
    
    // 保存原始位置信息
    this.originalParent = null;
    this.originalNextSibling = null;
    this.isTeleported = false;

    if (!this.sourceElement) {
      throw new Error(`DomTeleport: 无法找到源元素 "${source}"`);
    }

    // 保存初始位置
    this._saveOriginalPosition();
  }

  /**
   * 保存元素的原始位置
   * @private
   */
  _saveOriginalPosition() {
    this.originalParent = this.sourceElement.parentNode;
    this.originalNextSibling = this.sourceElement.nextSibling;
  }

  /**
   * 调试日志
   * @private
   */
  _log(...args) {
    if (this.debug) {
      console.log('[DomTeleport]', ...args);
    }
  }

  /**
   * 传送元素到目标位置
   * @param {string|HTMLElement} target - 目标元素（ID、选择器或 DOM 元素）
   * @param {string} position - 传送位置（append、prepend、before、after）
   * @returns {DomTeleport} - 返回实例以支持链式调用
   */
  to(target, position = TeleportPosition.APPEND) {
    const targetElement = getElement(target);

    if (!targetElement) {
      throw new Error(`DomTeleport: 无法找到目标元素 "${target}"`);
    }

    if (!(targetElement instanceof HTMLElement)) {
      throw new Error('DomTeleport: 目标元素不是有效的 HTML 元素');
    }

    try {
      switch (position) {
        case TeleportPosition.APPEND:
          targetElement.appendChild(this.sourceElement);
          this._log('元素已追加到目标元素内部末尾');
          break;

        case TeleportPosition.PREPEND:
          targetElement.insertBefore(this.sourceElement, targetElement.firstChild);
          this._log('元素已插入到目标元素内部开头');
          break;

        case TeleportPosition.BEFORE:
          if (!targetElement.parentNode) {
            throw new Error('DomTeleport: 目标元素没有父节点');
          }
          targetElement.parentNode.insertBefore(this.sourceElement, targetElement);
          this._log('元素已插入到目标元素之前');
          break;

        case TeleportPosition.AFTER:
          if (!targetElement.parentNode) {
            throw new Error('DomTeleport: 目标元素没有父节点');
          }
          targetElement.parentNode.insertBefore(this.sourceElement, targetElement.nextSibling);
          this._log('元素已插入到目标元素之后');
          break;

        default:
          throw new Error(`DomTeleport: 不支持的传送位置 "${position}"`);
      }

      this.isTeleported = true;
    } catch (error) {
      throw new Error(`DomTeleport: 传送失败 - ${error.message}`);
    }

    return this;
  }

  /**
   * 追加到目标元素内部末尾
   * @param {string|HTMLElement} target - 目标元素
   * @returns {DomTeleport} - 返回实例以支持链式调用
   */
  appendTo(target) {
    return this.to(target, TeleportPosition.APPEND);
  }

  /**
   * 插入到目标元素内部开头
   * @param {string|HTMLElement} target - 目标元素
   * @returns {DomTeleport} - 返回实例以支持链式调用
   */
  prependTo(target) {
    return this.to(target, TeleportPosition.PREPEND);
  }

  /**
   * 插入到目标元素之前
   * @param {string|HTMLElement} target - 目标元素
   * @returns {DomTeleport} - 返回实例以支持链式调用
   */
  insertBefore(target) {
    return this.to(target, TeleportPosition.BEFORE);
  }

  /**
   * 插入到目标元素之后
   * @param {string|HTMLElement} target - 目标元素
   * @returns {DomTeleport} - 返回实例以支持链式调用
   */
  insertAfter(target) {
    return this.to(target, TeleportPosition.AFTER);
  }

  /**
   * 将元素放回原位
   * @returns {DomTeleport} - 返回实例以支持链式调用
   */
  back() {
    if (!this.originalParent) {
      throw new Error('DomTeleport: 无法找到原始父节点');
    }

    try {
      if (this.originalNextSibling && this.originalNextSibling.parentNode === this.originalParent) {
        // 如果原始的下一个兄弟节点还在，插入到它之前
        this.originalParent.insertBefore(this.sourceElement, this.originalNextSibling);
      } else {
        // 否则追加到原始父节点末尾
        this.originalParent.appendChild(this.sourceElement);
      }
      
      this.isTeleported = false;
      this._log('元素已放回原位');
    } catch (error) {
      throw new Error(`DomTeleport: 放回原位失败 - ${error.message}`);
    }

    return this;
  }

  /**
   * 重置原始位置（以当前位置为新的原始位置）
   * @returns {DomTeleport} - 返回实例以支持链式调用
   */
  resetOriginalPosition() {
    this._saveOriginalPosition();
    this.isTeleported = false;
    this._log('原始位置已重置为当前位置');
    return this;
  }

  /**
   * 获取源元素
   * @returns {HTMLElement} - 源元素
   */
  getElement() {
    return this.sourceElement;
  }

  /**
   * 销毁实例（清理引用）
   */
  destroy() {
    this.sourceElement = null;
    this.originalParent = null;
    this.originalNextSibling = null;
    this.isTeleported = false;
  }
}

/**
 * 便捷函数：快速传送元素
 * @param {string|HTMLElement} source - 源元素
 * @param {string|HTMLElement} target - 目标元素
 * @param {string} position - 传送位置
 * @returns {DomTeleport} - DomTeleport 实例
 */
export function teleport(source, target, position = TeleportPosition.APPEND) {
  const instance = new DomTeleport(source);
  instance.to(target, position);
  return instance;
}

// 默认导出
export default DomTeleport;
